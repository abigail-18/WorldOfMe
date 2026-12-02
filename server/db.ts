import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const DB_PATH = path.resolve(process.cwd(), 'database.db');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH);
    dbInstance.exec('PRAGMA journal_mode = WAL;');
    dbInstance.exec('PRAGMA foreign_keys = ON;');
    initializeSchema(dbInstance);
    seedInitialData(dbInstance);
  }
  return dbInstance;
}

export function ensureUploadsDir(): string {
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  return uploadsDir;
}

export function calculateAge(birthday: string): number | null {
  if (!birthday) return null;
  const parsed = new Date(birthday);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - parsed.getFullYear();
  const monthDiff = today.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export const DEFAULT_FAVOURITE_CATEGORIES = [
  'Favourite foods',
  'Favourite drinks',
  'Favourite colours',
  'Favourite places',
  'Favourite books',
  'Favourite songs',
  'Favourite hobbies',
  'Favourite memories',
  'Favourite Bible verses',
  'Little things that make me happy',
  'Things that make me laugh',
];

function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      full_name TEXT NOT NULL DEFAULT '',
      nickname TEXT NOT NULL DEFAULT '',
      birthday TEXT NOT NULL DEFAULT '',
      hometown TEXT NOT NULL DEFAULT '',
      current_location TEXT NOT NULL DEFAULT '',
      college TEXT NOT NULL DEFAULT '',
      course_degree TEXT NOT NULL DEFAULT '',
      current_semester TEXT NOT NULL DEFAULT '',
      personality TEXT NOT NULL DEFAULT '',
      describing_words TEXT NOT NULL DEFAULT '',
      strengths TEXT NOT NULL DEFAULT '',
      favourite_things TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      currently_becoming TEXT NOT NULL DEFAULT '',
      daily_quote TEXT NOT NULL DEFAULT '',
      dream_career TEXT NOT NULL DEFAULT '',
      internship_goals TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      is_private INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS education_timeline (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      period TEXT NOT NULL,
      title TEXT NOT NULL,
      institution TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS education_subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      name TEXT NOT NULL,
      semester TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Studying',
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS education_skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Technical',
      level TEXT NOT NULL DEFAULT 'Learning'
    );

    CREATE TABLE IF NOT EXISTS education_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'Project',
      tech_or_issuer TEXT NOT NULL DEFAULT '',
      date_label TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      link_url TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS favourite_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      name TEXT NOT NULL,
      is_custom INTEGER NOT NULL DEFAULT 0,
      UNIQUE(user_id, name)
    );

    CREATE TABLE IF NOT EXISTS favourite_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      category_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES favourite_categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Personal',
      target_date TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL DEFAULT 'Medium',
      progress INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_date TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vision_board (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      quote_or_note TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Dream',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bucket_list (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Places I want to visit',
      description TEXT NOT NULL DEFAULT '',
      target_date TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      completed INTEGER NOT NULL DEFAULT 0,
      completed_date TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS memories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Everyday moments',
      description TEXT NOT NULL DEFAULT '',
      memory_date TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS faith_verses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      book TEXT NOT NULL,
      chapter TEXT NOT NULL,
      verse TEXT NOT NULL,
      verse_text TEXT NOT NULL,
      reflection TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS faith_prayers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      prayer_text TEXT NOT NULL,
      prayer_date TEXT NOT NULL DEFAULT '',
      answered INTEGER NOT NULL DEFAULT 0,
      answered_note TEXT NOT NULL DEFAULT '',
      is_private INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS faith_gratitude (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      entry_date TEXT NOT NULL,
      items_text TEXT NOT NULL,
      reflection TEXT NOT NULL DEFAULT '',
      is_private INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS faith_lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      kind TEXT NOT NULL DEFAULT 'Lesson',
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      entry_date TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS letters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      preset_type TEXT NOT NULL DEFAULT 'Custom',
      open_date TEXT NOT NULL,
      content TEXT NOT NULL,
      seal_color TEXT NOT NULL DEFAULT 'rose',
      opened_at TEXT NOT NULL DEFAULT '',
      is_private INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wishes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Personal',
      description TEXT NOT NULL DEFAULT '',
      target_date TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      fulfilled INTEGER NOT NULL DEFAULT 0,
      fulfilled_date TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS journal_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      entry_date TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      mood TEXT NOT NULL DEFAULT 'Peaceful',
      highlights TEXT NOT NULL DEFAULT '',
      grateful_for TEXT NOT NULL DEFAULT '',
      is_private INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Academic',
      achievement_date TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      certificate_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS love_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL DEFAULT '',
      recipient TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      vibe TEXT NOT NULL DEFAULT 'Sweet',
      note_date TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      is_private INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS day_moods (
      user_id INTEGER NOT NULL DEFAULT 1,
      mood_date TEXT NOT NULL,
      emoji TEXT NOT NULL DEFAULT '',
      label TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, mood_date)
    );
  `);

  const versionRow = db.prepare('PRAGMA user_version').get() as { user_version: number } | undefined;
  const userVersion = versionRow?.user_version ?? 0;
  if (userVersion < 1) {
    const existingNotes = db.prepare('SELECT COUNT(*) AS count FROM love_notes').get() as { count: number };
    if (existingNotes.count === 0) {
      const insertLoveNote = db.prepare(
        'INSERT INTO love_notes (title, recipient, message, vibe, note_date, photo_url, is_pinned) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      insertLoveNote.run(
        'Quiet Sunday Thought',
        'To the love of my life',
        'No matter how busy a week gets, thinking of your laugh still feels like opening a sunny window in a quiet room.',
        'Sweet',
        '2026-12-02',
        '',
        1
      );
      insertLoveNote.run(
        'A Little Promise',
        'My Forever Person',
        'I want to keep noticing all the small ordinary moments with you—slow coffee runs, late night talks, and cheering for every dream you chase.',
        'Little Promise',
        '2026-11-29',
        '',
        0
      );
    }
    db.exec('PRAGMA user_version = 1;');
  }

  if (userVersion < 2) {
    const existingMoods = db.prepare('SELECT COUNT(*) AS count FROM day_moods').get() as { count: number };
    if (existingMoods.count === 0) {
      const insertMood = db.prepare(
        'INSERT OR IGNORE INTO day_moods (mood_date, emoji, label, note) VALUES (?, ?, ?, ?)'
      );
      insertMood.run('2026-12-02', '🎀', 'Pretty Day', 'Started my scrapbook corner');
      insertMood.run('2026-12-01', '☕', 'Cozy', 'Warm cinnamon oats & quiet study');
      insertMood.run('2026-11-28', '🌧️', 'Rainy', 'Library wireframes & cozy tea');
      insertMood.run('2026-11-24', '🌸', 'Soft', 'Slow sunset walk');
    }
    db.exec('PRAGMA user_version = 2;');
  }

  if (userVersion < 3) {
    const columns = db.prepare('PRAGMA table_info(day_moods)').all() as Array<{ name: string }>;
    const hasPhotoUrl = columns.some((c) => c.name === 'photo_url');
    if (!hasPhotoUrl) {
      db.exec("ALTER TABLE day_moods ADD COLUMN photo_url TEXT NOT NULL DEFAULT '';");
    }
    db.exec('PRAGMA user_version = 3;');
  }

  if (userVersion < 4) {
    migrateToMultiUser(db);
    db.exec('PRAGMA user_version = 4;');
  }
}

function hasColumn(db: DatabaseSync, table: string, col: string): boolean {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return cols.some((c) => c.name === col);
}

function migrateToMultiUser(db: DatabaseSync): void {
  if (!hasColumn(db, 'users', 'display_name')) {
    db.exec("ALTER TABLE users ADD COLUMN display_name TEXT NOT NULL DEFAULT '';");
    db.exec('UPDATE users SET display_name = username WHERE display_name = "";');
  }

  const tablesNeedingUserId = [
    'education_timeline',
    'education_subjects',
    'education_skills',
    'education_projects',
    'favourite_items',
    'goals',
    'vision_board',
    'bucket_list',
    'memories',
    'faith_verses',
    'faith_prayers',
    'faith_gratitude',
    'faith_lessons',
    'letters',
    'wishes',
    'journal_entries',
    'achievements',
    'love_notes',
  ];

  for (const tbl of tablesNeedingUserId) {
    if (!hasColumn(db, tbl, 'user_id')) {
      db.exec(`ALTER TABLE ${tbl} ADD COLUMN user_id INTEGER NOT NULL DEFAULT 1;`);
    }
  }

  if (!hasColumn(db, 'profile', 'user_id')) {
    db.exec(`
      CREATE TABLE profile_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        full_name TEXT NOT NULL DEFAULT '',
        nickname TEXT NOT NULL DEFAULT '',
        birthday TEXT NOT NULL DEFAULT '',
        hometown TEXT NOT NULL DEFAULT '',
        current_location TEXT NOT NULL DEFAULT '',
        college TEXT NOT NULL DEFAULT '',
        course_degree TEXT NOT NULL DEFAULT '',
        current_semester TEXT NOT NULL DEFAULT '',
        personality TEXT NOT NULL DEFAULT '',
        describing_words TEXT NOT NULL DEFAULT '',
        strengths TEXT NOT NULL DEFAULT '',
        favourite_things TEXT NOT NULL DEFAULT '',
        bio TEXT NOT NULL DEFAULT '',
        currently_becoming TEXT NOT NULL DEFAULT '',
        daily_quote TEXT NOT NULL DEFAULT '',
        dream_career TEXT NOT NULL DEFAULT '',
        internship_goals TEXT NOT NULL DEFAULT '',
        photo_url TEXT NOT NULL DEFAULT '',
        is_private INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO profile_new (
        user_id, full_name, nickname, birthday, hometown, current_location,
        college, course_degree, current_semester, personality,
        describing_words, strengths, favourite_things, bio,
        currently_becoming, daily_quote, dream_career, internship_goals,
        photo_url, is_private, updated_at
      )
      SELECT
        1, full_name, nickname, birthday, hometown, current_location,
        college, course_degree, current_semester, personality,
        describing_words, strengths, favourite_things, bio,
        currently_becoming, daily_quote, dream_career, internship_goals,
        photo_url, is_private, updated_at
      FROM profile;
      DROP TABLE profile;
      ALTER TABLE profile_new RENAME TO profile;
    `);
  }

  if (!hasColumn(db, 'favourite_categories', 'user_id')) {
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec(`
      CREATE TABLE favourite_categories_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL DEFAULT 1,
        name TEXT NOT NULL,
        is_custom INTEGER NOT NULL DEFAULT 0,
        UNIQUE(user_id, name)
      );
      INSERT INTO favourite_categories_new (id, user_id, name, is_custom)
      SELECT id, 1, name, is_custom FROM favourite_categories;
      DROP TABLE favourite_categories;
      ALTER TABLE favourite_categories_new RENAME TO favourite_categories;
    `);
    db.exec('PRAGMA foreign_keys = ON;');
  }

  if (!hasColumn(db, 'day_moods', 'user_id')) {
    db.exec(`
      CREATE TABLE day_moods_new (
        user_id INTEGER NOT NULL DEFAULT 1,
        mood_date TEXT NOT NULL,
        emoji TEXT NOT NULL DEFAULT '',
        label TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        photo_url TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (user_id, mood_date)
      );
      INSERT INTO day_moods_new (user_id, mood_date, emoji, label, note, photo_url, updated_at)
      SELECT 1, mood_date, emoji, label, note, COALESCE(photo_url, ''), updated_at FROM day_moods;
      DROP TABLE day_moods;
      ALTER TABLE day_moods_new RENAME TO day_moods;
    `);
  }
}

export function provisionUserScrapbook(db: DatabaseSync, userId: number, displayName: string): void {
  const cleanName = displayName.trim() || 'Me';
  const firstWord = cleanName.split(/\s+/)[0] || cleanName;

  const existingProfile = db
    .prepare('SELECT id, full_name FROM profile WHERE user_id = ?')
    .get(userId) as { id: number; full_name: string } | undefined;

  if (existingProfile) {
    // If user #1 inherited the initial starter template, personalize the hero name to theirs
    if (userId === 1 && existingProfile.full_name === 'Clara Grace Bennett' && cleanName.toLowerCase() !== 'clara') {
      db.prepare('UPDATE profile SET full_name = ?, nickname = ? WHERE user_id = ?').run(
        cleanName,
        firstWord,
        userId
      );
    }
    return;
  }

  db.prepare(`
    INSERT INTO profile (
      user_id, full_name, nickname, bio, currently_becoming, daily_quote, photo_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    cleanName,
    firstWord,
    `Welcome to ${firstWord}’s little corner of the internet — a private place for my daily stories, moods, dreams, memories, and keepsakes.`,
    'Stepping into a fresh season—writing my story one soft, intentional day at a time.',
    'Romanticize the ordinary days; they are the ones you will miss the most.',
    ''
  );

  const insertCat = db.prepare(
    'INSERT OR IGNORE INTO favourite_categories (user_id, name, is_custom) VALUES (?, ?, 0)'
  );
  for (const name of DEFAULT_FAVOURITE_CATEGORIES) {
    insertCat.run(userId, name);
  }
}

function seedInitialData(db: DatabaseSync): void {
  const existingProfile = db.prepare('SELECT id FROM profile WHERE user_id = 1').get();
  if (existingProfile) {
    return;
  }

  db.prepare(`
    INSERT INTO profile (
      user_id, full_name, nickname, birthday, hometown, current_location,
      college, course_degree, current_semester, personality,
      describing_words, strengths, favourite_things, bio,
      currently_becoming, daily_quote, dream_career, internship_goals, photo_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    1,
    'Clara Grace Bennett',
    'Clar',
    '2005-05-14',
    'Willowbrook, Oregon',
    'Boston, Massachusetts',
    'St. Jude Liberal Arts & Tech College',
    'B.S. in Computer Science & Human-Centered Design',
    'Semester 5 · Junior Year',
    'INFJ · Soft-spoken observer, hopeless romantic for slow mornings, deeply curious builder.',
    'Thoughtful, nostalgic, creative, faith-anchored, detail-loving',
    'Empathy in design, calm focus under pressure, storytelling, clean problem-solving',
    'Iced strawberry matcha, handwritten margin notes, pressed wildflowers, golden hour walks',
    'Just a girl documenting the quiet beauty of growing up—collecting Sunday sermons, rainy cafe study sessions, handwritten letters, and dreams I am slowly building into reality.',
    'Learning to move gently without rushing my seasons—becoming someone brave enough to build meaningful technology while keeping a soft, grateful heart.',
    'Romanticize the ordinary days; they are the ones you will miss the most.',
    'Product Designer & Creative Front-End Engineer building gentle, human-first tools',
    'Summer UI/UX Engineering Internship in a mission-driven design studio',
    '/src/assets/images/hero_scrapbook_portrait_1796217875042.jpg'
  );

  // Education timeline
  const insertTimeline = db.prepare(
    'INSERT INTO education_timeline (period, title, institution, description, sort_order) VALUES (?, ?, ?, ?, ?)'
  );
  insertTimeline.run('2024 – Present', 'B.S. Computer Science & Design', 'St. Jude College', 'Focusing on interactive web systems, typography, and accessible interfaces.', 1);
  insertTimeline.run('Summer 2026', 'Design Systems Fellow', 'Atelier Digital Collective', 'Building accessible component libraries and playful micro-interactions.', 2);
  insertTimeline.run('2020 – 2024', 'High School Honours Diploma', 'Willowbrook Academy', 'Editor of the literary magazine and captain of the photography club.', 3);

  const insertSubject = db.prepare(
    'INSERT INTO education_subjects (name, semester, status, notes) VALUES (?, ?, ?, ?)'
  );
  insertSubject.run('Human-Computer Interaction', 'Semester 5', 'Studying', 'Loving the studio critiques and paper prototyping.');
  insertSubject.run('Database Management Systems', 'Semester 5', 'Studying', 'Learning relational modeling and clean query design.');
  insertSubject.run('Algorithms & Data Structures', 'Semester 4', 'Completed', 'Finished with an A- and lots of whiteboard doodles.');

  const insertSkill = db.prepare(
    'INSERT INTO education_skills (name, category, level) VALUES (?, ?, ?)'
  );
  insertSkill.run('Python', 'Programming Languages', 'Comfortable');
  insertSkill.run('HTML & CSS', 'Programming Languages', 'Confident');
  insertSkill.run('JavaScript & TypeScript', 'Programming Languages', 'Growing');
  insertSkill.run('SQL & SQLite', 'Technical Skills', 'Comfortable');
  insertSkill.run('Figma & Editorial Layout', 'Design', 'Confident');

  const insertProject = db.prepare(
    'INSERT INTO education_projects (title, type, tech_or_issuer, date_label, description, link_url) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertProject.run('A Little World of Me', 'Project', 'HTML, CSS, SQLite, Express', 'Dec 2026', 'My personal digital scrapbook, diary, and private life archive.', '');
  insertProject.run('Quiet Hours Study Timer', 'Project', 'JavaScript & CSS', 'Oct 2026', 'A distraction-free ambient Pomodoro desk companion for late library nights.', '');
  insertProject.run('Google UX Design Foundations', 'Certification', 'Coursera', 'Aug 2026', 'Completed user research, wireframing, and responsive accessibility modules.', '');

  // Favourite categories
  const defaultFavCategories = [
    'Favourite foods',
    'Favourite drinks',
    'Favourite colours',
    'Favourite places',
    'Favourite books',
    'Favourite songs',
    'Favourite hobbies',
    'Favourite memories',
    'Favourite Bible verses',
    'Little things that make me happy',
    'Things that make me laugh',
  ];
  const insertFavCat = db.prepare('INSERT INTO favourite_categories (name, is_custom) VALUES (?, 0)');
  for (const name of defaultFavCategories) {
    insertFavCat.run(name);
  }

  const getCatId = (name: string): number => {
    const row = db.prepare('SELECT id FROM favourite_categories WHERE name = ?').get(name) as { id: number };
    return row.id;
  };

  const insertFavItem = db.prepare(
    'INSERT INTO favourite_items (category_id, title, description, photo_url) VALUES (?, ?, ?, ?)'
  );
  insertFavItem.run(getCatId('Favourite drinks'), 'Iced Oat Matcha Latte', 'Especially in a clear glass while sitting by a sunny café window.', '/src/assets/images/memory_sunlit_picnic_1796217874831.jpg');
  insertFavItem.run(getCatId('Favourite foods'), 'Warm Almond Croissant', 'Crisp flaky edges, powdered sugar, and slow Saturday mornings.', '/src/assets/images/vision_paris_library_1796217877891.jpg');
  insertFavItem.run(getCatId('Favourite colours'), 'Dusty Rose, Ivory & Sage', 'Soft, warm, muted tones that feel like pressed flowers in an old novel.', '');
  insertFavItem.run(getCatId('Favourite places'), 'The Corner Window Table at Cedar Café', 'Where half my semester notes and diary pages were written.', '/src/assets/images/memory_cafe_study_1796217876099.jpg');
  insertFavItem.run(getCatId('Favourite books'), 'Little Women by Louisa May Alcott', 'Reads like a warm quilt in December.', '');
  insertFavItem.run(getCatId('Favourite songs'), 'Vienna — Billy Joel', 'My gentle reminder that there is no rush.', '');
  insertFavItem.run(getCatId('Favourite hobbies'), 'Pressing Wildflowers & Film Photography', 'Tucking petals inside heavy books until they become keepsakes.', '/src/assets/images/wish_pressed_flowers_1796217877023.jpg');
  insertFavItem.run(getCatId('Little things that make me happy'), 'Clean bedsheets on a rainy Sunday', 'And hearing distant thunder while holding a warm mug.', '');
  insertFavItem.run(getCatId('Things that make me laugh'), 'Voice notes from my sister at 11pm', 'Half storytelling, half uncontrollable giggling.', '');

  // Goals & Vision Board
  const insertGoal = db.prepare(
    'INSERT INTO goals (title, category, target_date, priority, progress, completed, completed_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  insertGoal.run('Maintain a 3.8+ GPA this semester', 'Academic', '2027-05-20', 'High', 78, 0, '', 'Stay consistent with weekly review Sundays.');
  insertGoal.run('Land a Summer UX/Engineering Internship', 'Career', '2027-04-01', 'High', 60, 0, '', 'Finish two case studies and practice thoughtful portfolio storytelling.');
  insertGoal.run('Read through the Book of Psalms slowly', 'Spiritual', '2027-03-15', 'Medium', 45, 0, '', 'One chapter every morning before checking my phone.');
  insertGoal.run('Save $2,500 for my solo Europe graduation trip', 'Financial', '2027-08-01', 'Medium', 52, 0, '', 'Setting aside internship & tutoring savings each month.');
  insertGoal.run('Build my first full-stack personal website', 'Learning', '2026-12-01', 'High', 100, 1, '2026-12-01', 'Finally created my own cozy corner of the internet!');

  const insertVision = db.prepare(
    'INSERT INTO vision_board (title, quote_or_note, image_url, category) VALUES (?, ?, ?, ?)'
  );
  insertVision.run('Slow Mornings in Paris', 'Fresh peonies, warm croissants, and writing poetry by an open wooden window.', '/src/assets/images/vision_paris_library_1796217877891.jpg', 'Travel');
  insertVision.run('Quiet Creative Studio', 'A sunlit desk filled with leather notebooks, espresso cups, and gentle music.', '/src/assets/images/memory_cafe_study_1796217876099.jpg', 'Career');
  insertVision.run('Golden Coastlines', 'Taking time to rest and watch pastel sunsets without checking the clock.', '/src/assets/images/memory_coastal_sunset_1796217876279.jpg', 'Peace');

  // Bucket List
  const insertBucket = db.prepare(
    'INSERT INTO bucket_list (title, category, description, target_date, photo_url, completed, completed_date) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  insertBucket.run('Watch the sunrise from a quiet coastal cliff', 'Places I want to visit', 'Bring a thermos of tea and a polaroid camera.', '2027-07-10', '/src/assets/images/memory_coastal_sunset_1796217876279.jpg', 1, '2026-08-19');
  insertBucket.run('Have a flower-pressing picnic in a spring meadow', 'Things I want to experience', 'Strawberry matcha, linen blanket, and handwritten journal pages.', '2026-06-01', '/src/assets/images/memory_sunlit_picnic_1796217874831.jpg', 1, '2026-05-24');
  insertBucket.run('Spend a rainy morning in a Parisian bookshop', 'Places I want to visit', 'Pick out a vintage edition and write a postcard to my family.', '2027-09-15', '/src/assets/images/vision_paris_library_1796217877891.jpg', 0, '');
  insertBucket.run('Bake a three-layer vanilla bean celebration cake from scratch', 'Skills I want to learn', 'Decorate it with fresh edible chamomile and berries.', '2027-05-14', '', 0, '');
  insertBucket.run('Graduate with honours & frame my thesis', 'Academic milestones', 'Celebrate with everyone who prayed and cheered for me.', '2028-05-18', '', 0, '');

  // Memories
  const insertMemory = db.prepare(
    'INSERT INTO memories (title, category, description, memory_date, location, photo_url) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertMemory.run('Golden Meadow Matcha Picnic', 'Friends', 'Spent four whole hours talking about dreams, taking film photos, and braiding chamomile stems.', '2026-05-24', 'Meadowbrook Park', '/src/assets/images/memory_sunlit_picnic_1796217874831.jpg');
  insertMemory.run('Morning Study at Cedar Corner', 'College', 'My favourite window seat before midterms—latte art and quiet classical guitar overhead.', '2026-10-12', 'Boston, MA', '/src/assets/images/memory_cafe_study_1796217876099.jpg');
  insertMemory.run('Pastel Tide at Half Moon Bay', 'Travel', 'The sky turned the softest shade of rose and apricot right as the tide rolled back.', '2026-08-19', 'Oregon Coast', '/src/assets/images/memory_coastal_sunset_1796217876279.jpg');

  // Faith & Gratitude
  const insertVerse = db.prepare(
    'INSERT INTO faith_verses (book, chapter, verse, verse_text, reflection) VALUES (?, ?, ?, ?, ?)'
  );
  insertVerse.run('Ecclesiastes', '3', '11', 'He has made everything beautiful in its time.', 'Whenever I feel behind in life, this verse steadies my pace.');
  insertVerse.run('Psalm', '46', '5', 'God is within her, she will not fall; God will help her at break of day.', 'My anchor verse since freshman year.');

  const insertPrayer = db.prepare(
    'INSERT INTO faith_prayers (title, prayer_text, prayer_date, answered, answered_note) VALUES (?, ?, ?, ?, ?)'
  );
  insertPrayer.run('Peace for Semester 5 & Future Direction', 'Lord, guide my hands in my studies and open the right doors for my summer internship without anxiety.', '2026-11-18', 0, '');
  insertPrayer.run('Gratitude for Deep Friendships', 'Thank You for bringing gentle, encouraging friends into my college chapter.', '2026-09-04', 1, 'Found such a warm small group this autumn.');

  const insertGratitude = db.prepare(
    'INSERT INTO faith_gratitude (entry_date, items_text, reflection) VALUES (?, ?, ?)'
  );
  insertGratitude.run('2026-12-01', '1. Warm sunlight through the bedroom curtains\n2. Mom’s surprise care package\n3. Finishing my database lab without bugs', 'Even ordinary Tuesdays carry small mercies.');

  const insertLesson = db.prepare(
    'INSERT INTO faith_lessons (kind, title, content, entry_date) VALUES (?, ?, ?, ?)'
  );
  insertLesson.run('Lesson', 'Slow growth is still real growth', 'Seeds spend months unseen underground before blooming—don’t despise quiet seasons.', '2026-10-28');
  insertLesson.run('Spiritual Goal', 'Keep a Sunday Sabbath away from screens', 'Read, walk, journal, and rest intentionally.', '2026-11-01');

  // Letters to Future Me
  const insertLetter = db.prepare(
    'INSERT INTO letters (title, preset_type, open_date, content, seal_color, opened_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertLetter.run(
    'To the girl finishing 2026',
    'Custom',
    '2026-12-01',
    'Dear Clara,\n\nIf you are opening this, you made it through the whirlwind of midterms and built your very own digital scrapbook! I hope you remember how proud I am of your curiosity and gentleness.\n\nKeep dreaming softly,\nPast You ♡',
    'rose',
    '2026-12-02'
  );
  insertLetter.run(
    'Future Me in One Year',
    'Future me in one year',
    '2027-12-02',
    'Dear 22-year-old Clara,\n\nI wonder where you are sitting as you read this. Did you get the summer internship you prayed about? Did you keep pressing flowers into your notebooks? Whatever happened this year, remember you are deeply loved.\n\nWith love,\nDecember 2026 Clara',
    'sage',
    ''
  );
  insertLetter.run(
    'Future Me After Graduation',
    'Future me after graduation',
    '2028-05-20',
    'Happy Graduation, Clara!! You worked so hard through late nights and early library mornings. Take a deep breath—you made it!',
    'gold',
    ''
  );

  // Wishes
  const insertWish = db.prepare(
    'INSERT INTO wishes (title, category, description, target_date, photo_url, fulfilled, fulfilled_date) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  insertWish.run('A vintage 35mm film camera of my own', 'Creative', 'To document family dinners and college weekends without screens.', '2027-05-14', '/src/assets/images/wish_pressed_flowers_1796217877023.jpg', 0, '');
  insertWish.run('A quiet apartment window for growing herbs & flowers', 'Home', 'Morning sunlight, linen curtains, and a wooden desk.', '2028-06-01', '', 0, '');
  insertWish.run('Publish my personal digital world online', 'Personal', 'A cozy sanctuary that feels completely like me.', '2026-12-02', '/src/assets/images/hero_scrapbook_portrait_1796217875042.jpg', 1, '2026-12-02');

  // Journal Entries
  const insertJournal = db.prepare(
    'INSERT INTO journal_entries (entry_date, title, content, mood, highlights, grateful_for) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertJournal.run(
    '2026-12-02',
    'December mornings & new beginnings',
    'Woke up early while the sky was still pale pink. Made warm cinnamon oats and started organizing all my favourite memories, verses, and dreams into this little digital scrapbook. It feels so grounding to have a quiet place that belongs only to me.',
    'Peaceful',
    'Morning quiet time, organizing my vision board, hot tea',
    'Quiet mornings, good health, creative energy'
  );
  insertJournal.run(
    '2026-11-28',
    'Rainy walk across campus',
    'The autumn leaves were golden against the wet cobblestone path. Spent two hours in the library sketching layouts for my HCI project.',
    'Reflective',
    'Finished my HCI wireframe prototype',
    'Warm coat, cosy study playlist, encouraging text from Dad'
  );

  // Achievements
  const insertAchievement = db.prepare(
    'INSERT INTO achievements (title, category, achievement_date, description, certificate_url) VALUES (?, ?, ?, ?, ?)'
  );
  insertAchievement.run('Dean’s Honours List — Spring Semester', 'Academic', '2026-05-18', 'Awarded for maintaining top academic standing in Computer Science & Design.', '');
  insertAchievement.run('Campus Photography Exhibition Feature', 'Personal', '2026-10-04', 'My 35mm coastal sunset print was selected for the student art gallery.', '/src/assets/images/memory_coastal_sunset_1796217876279.jpg');
  insertAchievement.run('Youth Choir & Hospitality Lead', 'Spiritual', '2026-07-12', 'Served consistently through the summer retreat welcoming new students.', '');
}
