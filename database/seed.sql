-- =====================================================================
-- LinguaLink - demo data
-- Run after schema.sql (the backend script "npm run db:init" runs both).
--
-- Default administrator : admin@lingualink.com / Admin@123
-- Every demo user       : <email below>       / Password@123
-- Passwords are stored only as bcrypt hashes (cost factor 10). Every hash has its own random salt,
-- so learners with the same demo password still have different hashes.
-- =====================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------
-- Language catalogue: 12 common languages with their ISO 639-1 codes.
-- Fixed ids are used so the rows below (and the tests) can refer to them,
-- e.g. 1 = English, 2 = Arabic.
-- ---------------------------------------------------------------------
INSERT INTO languages (id, code, name) VALUES
    (1, 'en', 'English'),
    (2, 'ar', 'Arabic'),
    (3, 'fr', 'French'),
    (4, 'es', 'Spanish'),
    (5, 'zh', 'Chinese (Mandarin)'),
    (6, 'de', 'German'),
    (7, 'ja', 'Japanese'),
    (8, 'ko', 'Korean'),
    (9, 'ru', 'Russian'),
    (10, 'pt', 'Portuguese'),
    (11, 'it', 'Italian'),
    (12, 'tr', 'Turkish');

-- ---------------------------------------------------------------------
-- Accounts: 1 administrator (id 1) and 11 learners (ids 2-12).
-- Daniel (id 12) is blocked, to test that blocked users cannot log in
-- and are hidden from partner search.
-- ---------------------------------------------------------------------
-- Hash of "Admin@123"
INSERT INTO users (id, email, password_hash, display_name, role, status, country, bio) VALUES
    (1, 'admin@lingualink.com', '$2a$10$oNR.Ckh5NfnGdyZDlizJE.vgUVkijKCYnLSAPZQEjTd7a0cklX5OC',
     'Platform Admin', 'admin', 'active', 'Morocco', 'Administrator account of the LinguaLink platform.');

-- Hash of "Password@123"
INSERT INTO users (id, email, password_hash, display_name, role, status, country, bio) VALUES
    (2,  'youssef@example.com', '$2a$10$5224F4riCr6W4Ii20gN6xeKJICT0Wr21GS/kwUtla8hg7PfxDBfja',
     'Youssef El Amrani', 'user', 'active', 'Morocco',
     'Computer science student from Casablanca. I want to improve my spoken English for my studies.'),
    (3,  'emily@example.com', '$2a$10$4DCv2go66udQWfY5JWDsTesBhHlSh8X1CPKOq2r/XET6FleeAXxBO',
     'Emily Carter', 'user', 'active', 'United Kingdom',
     'History student. I am learning Arabic and I would love to practise with native speakers.'),
    (4,  'liwei@example.com', '$2a$10$6YH/WaHIilNONcUiYOoGRuvhTr.RwCI.Y5LZzmCkYQX8iLSEMCBNK',
     'Li Wei', 'user', 'active', 'China',
     'Engineering student. Happy to help with Mandarin in exchange for English or Arabic practice.'),
    (5,  'sofia@example.com', '$2a$10$0yvI7o2bF81w9CmVKiWW6edglG8qc1kHZgyGBjMC6.cYIpHa5GCoW',
     'Sofia Martinez', 'user', 'active', 'Spain',
     'I love travelling and cooking. Looking for English and French partners.'),
    (6,  'lucas@example.com', '$2a$10$UhLNKl4khR9ENeQHJihLXuR9e8wiYdCCC5D1WesDLLsI8ZUQohjhe',
     'Lucas Dubois', 'user', 'active', 'France',
     'Business student from Lyon, preparing an exchange semester in Madrid.'),
    (7,  'hana@example.com', '$2a$10$LRK9.4Y96YS1NV2HOQKPbO.4fDwLGWchxMsH23eznFETjN9wj6DeW',
     'Hana Kim', 'user', 'active', 'South Korea',
     'Design student. I can help with Korean and I am learning English and Japanese.'),
    (8,  'john@example.com', '$2a$10$FUkqEz4ERvzzkJCF87eZeezX7LCYRkwCkJKKFf5haMwhgIFnETc1q',
     'John Miller', 'user', 'active', 'United States',
     'Software developer learning Spanish and a little Korean.'),
    (9,  'fatima@example.com', '$2a$10$8cVZtWthLN0WpI4YJP/T5.NPtmIPczXHiKX6zc7fii5WHUWYbB1iS',
     'Fatima Zahra', 'user', 'active', 'Morocco',
     'Medical student from Rabat. I speak Arabic and French and I am working on my English.'),
    (10, 'kenji@example.com', '$2a$10$w3X6PsXLwWwSsA9GgWP6BeHIxxiKuLPtTzrAmb4fLvkHDhOpclQ8G',
     'Kenji Sato', 'user', 'active', 'Japan',
     'Exchange student who enjoys films and music. Learning English and Korean.'),
    (11, 'anna@example.com', '$2a$10$IOJUPs2Qe1FCdeHORMPq3.OcW4iY1Sswr4a1lg/OcwbOxPxT9FheO',
     'Anna Schmidt', 'user', 'active', 'Germany',
     'Master student in linguistics. Interested in Arabic and advanced English conversation.'),
    (12, 'daniel@example.com', '$2a$10$Ou/omK6Ko..4zCtc/3kif.kLbPXpRO.4ugzIL5o.ZsjHJQS3.F10G',
     'Daniel Brown', 'user', 'blocked', 'Canada',
     'Account blocked by an administrator after several reports.');

-- ---------------------------------------------------------------------
-- Language profiles (type native -> level NATIVE, type learning -> CEFR level)
-- Each row is (user_id, language_id, type, level). Every learner has at
-- least one native and one learning language, the minimum the app requires.
-- The pairs are chosen so that matches exist, e.g. Youssef (native Arabic,
-- learning English) and Emily (native English, learning Arabic).
-- Fatima (id 9) has two native languages (Arabic and French).
-- ---------------------------------------------------------------------
INSERT INTO user_languages (user_id, language_id, type, level) VALUES
    (2, 2, 'native', 'NATIVE'),   (2, 1, 'learning', 'B1'), (2, 5, 'learning', 'A2'),
    (3, 1, 'native', 'NATIVE'),   (3, 2, 'learning', 'A2'),
    (4, 5, 'native', 'NATIVE'),   (4, 1, 'learning', 'B2'), (4, 2, 'learning', 'A1'),
    (5, 4, 'native', 'NATIVE'),   (5, 1, 'learning', 'B1'), (5, 3, 'learning', 'A2'),
    (6, 3, 'native', 'NATIVE'),   (6, 4, 'learning', 'B1'), (6, 5, 'learning', 'A1'),
    (7, 8, 'native', 'NATIVE'),   (7, 1, 'learning', 'B2'), (7, 7, 'learning', 'A2'),
    (8, 1, 'native', 'NATIVE'),   (8, 4, 'learning', 'A2'), (8, 8, 'learning', 'A1'),
    (9, 2, 'native', 'NATIVE'),   (9, 3, 'native', 'NATIVE'), (9, 1, 'learning', 'A2'),
    (10, 7, 'native', 'NATIVE'),  (10, 1, 'learning', 'B1'), (10, 8, 'learning', 'A1'),
    (11, 6, 'native', 'NATIVE'),  (11, 1, 'learning', 'C1'), (11, 2, 'learning', 'A1'),
    (12, 1, 'native', 'NATIVE'),  (12, 2, 'learning', 'A1');

-- ---------------------------------------------------------------------
-- Connections: one example of each status.
--   accepted: 1 (Emily-Youssef), 4 (Lucas-Sofia), 5 (Hana-Kenji) -> can chat
--   pending : 2 (Li Wei -> Youssef), 3 (Fatima -> Emily)       -> waiting for an answer
--   declined: 6 (John -> Sofia)
-- ---------------------------------------------------------------------
INSERT INTO connections (id, requester_id, receiver_id, status, intro_message, created_at, updated_at) VALUES
    (1, 3, 2, 'accepted', 'Hi Youssef! I am learning Arabic. Shall we practise together?', '2026-12-01 09:15:00', '2026-12-01 10:02:00'),
    (2, 4, 2, 'pending',  'Hello! I can help you with Mandarin if you help me with Arabic.', '2026-12-10 14:20:00', '2026-12-10 14:20:00'),
    (3, 9, 3, 'pending',  'Hi Emily, I would like to practise English with you.', '2026-12-11 08:00:00', '2026-12-11 08:00:00'),
    (4, 6, 5, 'accepted', 'Hola Sofia! Spanish for French?', '2026-12-05 18:30:00', '2026-12-05 19:00:00'),
    (5, 7, 10, 'accepted', 'Hi Kenji, Korean and Japanese exchange?', '2026-12-06 11:00:00', '2026-12-06 12:45:00'),
    (6, 8, 5, 'declined', 'Hi, can we practise Spanish?', '2026-12-07 16:00:00', '2026-12-08 09:00:00');

-- ---------------------------------------------------------------------
-- Messages: only inside accepted connections. read_at = NULL means the
-- receiver has not read the message yet (shown as an unread counter).
-- ---------------------------------------------------------------------
INSERT INTO messages (connection_id, sender_id, content, created_at, read_at) VALUES
    (1, 3, 'Marhaba Youssef! Thank you for accepting my request.', '2026-12-01 10:05:00', '2026-12-01 10:06:00'),
    (1, 2, 'Marhaba Emily! You are welcome. How long have you been learning Arabic?', '2026-12-01 10:07:00', '2026-12-01 10:09:00'),
    (1, 3, 'About one year. I can read, but speaking is still difficult for me.', '2026-12-01 10:10:00', '2026-12-01 10:12:00'),
    (1, 2, 'No problem. We can do 30 minutes in Arabic and 30 minutes in English every Saturday.', '2026-12-01 10:14:00', '2026-12-01 10:20:00'),
    (1, 3, 'Perfect! See you on Saturday.', '2026-12-01 10:21:00', NULL),
    (4, 6, 'Salut Sofia, merci! On commence quand ?', '2026-12-05 19:05:00', '2026-12-05 19:10:00'),
    (4, 5, 'Hola Lucas, ¿qué tal el domingo?', '2026-12-05 19:12:00', NULL),
    (5, 10, 'Konnichiwa Hana! Nice to meet you.', '2026-12-06 13:00:00', '2026-12-06 13:30:00');

-- ---------------------------------------------------------------------
-- Reports: two open reports about the blocked user Daniel, and one
-- dismissed report, so the admin reports page has data for each filter.
-- ---------------------------------------------------------------------
INSERT INTO reports (reporter_id, reported_user_id, reason, details, status, created_at) VALUES
    (3, 12, 'spam', 'This user sent me the same advertising link several times.', 'open', '2026-12-12 10:00:00'),
    (9, 12, 'harassment', 'Rude messages after I declined the request.', 'open', '2026-12-13 15:30:00'),
    (5, 8, 'other', 'Test report, the issue was a misunderstanding.', 'dismissed', '2026-12-09 12:00:00');
