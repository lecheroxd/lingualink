/**
 * Partner discovery: search and filter compatible language partners.
 */
import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Col, Empty, Input, Pagination, Row, Select, Spin, Switch, Typography } from 'antd';
import { partnerApi, languageApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import PartnerCard from '../components/PartnerCard';
import PageError from '../components/PageError';

const PAGE_SIZE = 9;
const NO_FILTERS = { q: '', languageId: undefined, country: '', mutualOnly: false };

export default function DiscoverPage() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0 });
  const [languages, setLanguages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    languageApi.list().then((response) => setLanguages(response.languages)).catch(() => setLanguages([]));
  }, []);

  const search = useCallback(() => {
    setIsLoading(true);
    setError(null);
    partnerApi
      .search({
        q: filters.q || undefined,
        languageId: filters.languageId,
        country: filters.country || undefined,
        mutualOnly: filters.mutualOnly || undefined,
        page,
        pageSize: PAGE_SIZE,
      })
      .then(setResult)
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setIsLoading(false));
  }, [filters, page]);

  // Wait briefly after typing before sending a new search request
  useEffect(() => {
    const timer = setTimeout(search, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const updateFilter = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  };

  // True when at least one filter is in use, to show the "Clear filters" button
  const hasFilters = Boolean(filters.q || filters.languageId || filters.country || filters.mutualOnly);
  const clearFilters = () => {
    setFilters(NO_FILTERS);
    setPage(1);
  };

  // The pagination is below the cards: go back to the top so the new page is visible
  const changePage = (newPage) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateConnection = (partnerId, connection) => {
    setResult((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === partnerId ? { ...item, connection } : item)),
    }));
  };

  return (
    <div className="page">
      <div className="page-title">
        <div>
          <Typography.Title level={3}>Find language partners</Typography.Title>
          <Typography.Text type="secondary">
            Partners are ranked by how well their languages complement yours (100 = perfect two-way exchange).
          </Typography.Text>
        </div>
      </div>

      <Card className="filter-bar">
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} md={8}>
            <Input.Search
              allowClear
              placeholder="Search by name or interests"
              value={filters.q}
              onChange={(event) => updateFilter('q', event.target.value)}
              aria-label="Search partners"
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              style={{ width: '100%' }}
              placeholder="Native language"
              value={filters.languageId}
              onChange={(value) => updateFilter('languageId', value)}
              options={languages.map((language) => ({ value: language.id, label: language.name }))}
              data-testid="language-filter"
            />
          </Col>
          <Col xs={24} sm={12} md={5}>
            <Input
              allowClear
              placeholder="Full country name, e.g. China"
              aria-label="Filter by country (full name)"
              value={filters.country}
              onChange={(event) => updateFilter('country', event.target.value)}
            />
          </Col>
          <Col xs={24} md={5}>
            <label className="switch-label">
              <Switch checked={filters.mutualOnly} onChange={(checked) => updateFilter('mutualOnly', checked)} />
              <span>Perfect exchanges only</span>
            </label>
          </Col>
        </Row>
      </Card>

      {error && <PageError message={error} onRetry={search} />}

      <Spin spinning={isLoading}>
        <Typography.Text type="secondary" className="result-count">
          {result.total} partner{result.total === 1 ? '' : 's'} found
          {hasFilters && (
            <Button type="link" size="small" onClick={clearFilters}>Clear filters</Button>
          )}
        </Typography.Text>
        {!isLoading && result.items.length === 0 && !error && (
          <Card><Empty description="No partner matches these filters. Try removing a filter." /></Card>
        )}
        <Row gutter={[16, 16]}>
          {result.items.map((partner) => (
            <Col xs={24} md={12} xl={8} key={partner.id}>
              <PartnerCard partner={partner} onConnectionChange={updateConnection} />
            </Col>
          ))}
        </Row>
        {result.total > PAGE_SIZE && (
          <Pagination
            style={{ marginTop: 16, textAlign: 'center' }}
            current={page}
            pageSize={PAGE_SIZE}
            total={result.total}
            onChange={changePage}
            showSizeChanger={false}
          />
        )}
      </Spin>
    </div>
  );
}
