import { Space, Tag, Typography } from 'antd';

/** Shows native and learning languages as coloured tags. */
export default function LanguageTags({ native = [], learning = [], compact = false }) {
  return (
    <Space direction={compact ? 'horizontal' : 'vertical'} size={4} wrap>
      <span>
        {!compact && <Typography.Text type="secondary" className="tag-label">Speaks </Typography.Text>}
        {native.map((language) => (
          <Tag color="green" key={`n-${language.languageId ?? language.name}`}>{language.name}</Tag>
        ))}
      </span>
      <span>
        {!compact && <Typography.Text type="secondary" className="tag-label">Learning </Typography.Text>}
        {learning.map((language) => (
          <Tag color="blue" key={`l-${language.languageId ?? language.name}`}>
            {language.name}{language.level ? ` · ${language.level}` : ''}
          </Tag>
        ))}
      </span>
    </Space>
  );
}
