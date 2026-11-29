import {
  Sunrise,
  Sunset,
  Moon,
  Sun,
  HandHeart,
  Sparkles,
} from "lucide-react";

export const ADHKAR_CATEGORIES = [
  {
    id: "morning",
    label: "Morning Adhkar",
    description: "Remembrances to begin the day, after Fajr until sunrise.",
    icon: Sunrise,
  },
  {
    id: "evening",
    label: "Evening Adhkar",
    description: "Remembrances for the late afternoon and evening.",
    icon: Sunset,
  },
  {
    id: "sleep",
    label: "Before Sleep",
    description: "What is said when going to bed.",
    icon: Moon,
  },
  {
    id: "waking",
    label: "After Waking Up",
    description: "The first words of the day, on waking.",
    icon: Sun,
  },
  {
    id: "daily",
    label: "Daily Supplications",
    description: "Duas for everyday moments and needs.",
    icon: HandHeart,
  },
  {
    id: "general",
    label: "General Dhikr",
    description: "Short, repeated remembrance at any time.",
    icon: Sparkles,
  },
];

export const categoryById = (id) => ADHKAR_CATEGORIES.find((c) => c.id === id);