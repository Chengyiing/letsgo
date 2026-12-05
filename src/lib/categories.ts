export interface Category {
  id: string;
  label: string;
  emoji: string;
  color: string;
  soft: string;
}

export const CATEGORIES: Category[] = [
  { id: "study", label: "Study", emoji: "📚", color: "#5B6CFF", soft: "#EEF0FF" },
  { id: "food", label: "Food", emoji: "🍜", color: "#E4547D", soft: "#FFEDF3" },
  { id: "gym", label: "Gym", emoji: "🏋️", color: "#C41230", soft: "#FBE9EC" },
  { id: "events", label: "Events", emoji: "🎟️", color: "#8B5CF6", soft: "#F3EEFF" },
  { id: "sports", label: "Sports", emoji: "🏸", color: "#17B890", soft: "#E7FAF4" },
  { id: "fun", label: "Fun", emoji: "🎲", color: "#EBA93C", soft: "#FFF6E4" },
  { id: "travel", label: "Travel", emoji: "🧳", color: "#2BA8C9", soft: "#E6F7FB" },
  { id: "other", label: "Other", emoji: "✨", color: "#64748B", soft: "#F1F5F9" },
];

export function getCategory(id: string): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export function categoryGradient(id: string): string {
  const map: Record<string, [string, string]> = {
    study: ["#6E7BFF", "#3F51D6"],
    food: ["#F2729B", "#C93F72"],
    gym: ["#E14B62", "#A30E27"],
    events: ["#A78BFA", "#7C3AED"],
    sports: ["#3ED6B0", "#0E9C7D"],
    fun: ["#F7C25A", "#D99A1F"],
    travel: ["#55C6E0", "#1E88A8"],
    other: ["#94A3B8", "#475569"],
  };
  const [a, b] = map[id] ?? map.other;
  return `linear-gradient(140deg, ${a} 0%, ${b} 100%)`;
}

export const AUDIENCE_LABEL: Record<string, string> = {
  everyone: "Everyone",
  undergrad: "Undergrad",
  grad: "Grad",
};

export const INTERESTS = [
  "Coffee",
  "Boba",
  "Gym",
  "Running",
  "Hiking",
  "Museums",
  "Concerts",
  "Gaming",
  "Board games",
  "Photography",
  "Cooking",
  "Travel",
  "Tennis",
  "Basketball",
  "Badminton",
  "Startups",
  "Design",
  "Music",
  "Film",
  "Reading",
];
