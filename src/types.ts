export type PageId =
  | 'home'
  | 'about'
  | 'education'
  | 'favourites'
  | 'goals'
  | 'bucketlist'
  | 'memories'
  | 'faith'
  | 'letters'
  | 'wishes'
  | 'journal'
  | 'achievements'
  | 'mylove';

export interface AuthUser {
  id: number;
  username: string;
  display_name?: string;
}

export interface Profile {
  id: number;
  full_name: string;
  nickname: string;
  birthday: string;
  age: number | null;
  hometown: string;
  current_location: string;
  college: string;
  course_degree: string;
  current_semester: string;
  personality: string;
  describing_words: string;
  strengths: string;
  favourite_things: string;
  bio: string;
  currently_becoming: string;
  daily_quote: string;
  dream_career: string;
  internship_goals: string;
  photo_url: string;
}

export interface DashboardData {
  age: number | null;
  currentSemester: string;
  goalsCompleted: number;
  goalsTotal: number;
  bucketCompleted: number;
  bucketTotal: number;
  bucketPercent: number;
  memoriesTotal: number;
  achievementsTotal: number;
  wishesFulfilled: number;
  wishesTotal: number;
  recentJournal: Array<{ id: number; entry_date: string; title: string; mood: string }>;
  countdowns: Array<{ id: number; title: string; date: string; kind: string; daysLeft: number }>;
}

export interface RandomMeFact {
  kind: string;
  title: string;
  detail: string;
  meta?: string;
  photo_url?: string;
}

export interface EducationTimelineItem {
  id: number;
  period: string;
  title: string;
  institution: string;
  description: string;
  sort_order: number;
}

export interface EducationSubject {
  id: number;
  name: string;
  semester: string;
  status: string;
  notes: string;
}

export interface EducationSkill {
  id: number;
  name: string;
  category: string;
  level: string;
}

export interface EducationProject {
  id: number;
  title: string;
  type: string;
  tech_or_issuer: string;
  date_label: string;
  description: string;
  link_url: string;
}

export interface FavouriteCategory {
  id: number;
  name: string;
  is_custom: number;
}

export interface FavouriteItem {
  id: number;
  category_id: number;
  category_name: string;
  title: string;
  description: string;
  photo_url: string;
}

export interface GoalItem {
  id: number;
  title: string;
  category: string;
  target_date: string;
  priority: string;
  progress: number;
  completed: number;
  completed_date: string;
  notes: string;
}

export interface VisionBoardItem {
  id: number;
  title: string;
  quote_or_note: string;
  image_url: string;
  category: string;
}

export interface BucketListItem {
  id: number;
  title: string;
  category: string;
  description: string;
  target_date: string;
  photo_url: string;
  completed: number;
  completed_date: string;
}

export interface MemoryItem {
  id: number;
  title: string;
  category: string;
  description: string;
  memory_date: string;
  location: string;
  photo_url: string;
}

export interface FaithVerse {
  id: number;
  book: string;
  chapter: string;
  verse: string;
  verse_text: string;
  reflection: string;
}

export interface FaithPrayer {
  id: number;
  title: string;
  prayer_text: string;
  prayer_date: string;
  answered: number;
  answered_note: string;
}

export interface FaithGratitude {
  id: number;
  entry_date: string;
  items_text: string;
  reflection: string;
}

export interface FaithLesson {
  id: number;
  kind: string;
  title: string;
  content: string;
  entry_date: string;
}

export interface LetterItem {
  id: number;
  title: string;
  preset_type: string;
  open_date: string;
  seal_color: string;
  opened_at: string;
  created_at: string;
  is_locked: boolean;
  content: string | null;
}

export interface WishItem {
  id: number;
  title: string;
  category: string;
  description: string;
  target_date: string;
  photo_url: string;
  fulfilled: number;
  fulfilled_date: string;
}

export interface JournalEntry {
  id: number;
  entry_date: string;
  title: string;
  content: string;
  mood: string;
  highlights: string;
  grateful_for: string;
}

export interface AchievementItem {
  id: number;
  title: string;
  category: string;
  achievement_date: string;
  description: string;
  certificate_url: string;
}

export interface LoveNote {
  id: number;
  title: string;
  recipient: string;
  message: string;
  vibe: string;
  note_date: string;
  photo_url: string;
  is_pinned: number;
}

export interface DayMood {
  mood_date: string;
  emoji: string;
  label: string;
  note: string;
  photo_url: string;
}
