import {
  BookOpen,
  FileText,
  Dumbbell,
  Swords,
  ListChecks,
  PlayCircle,
  type LucideIcon,
} from 'lucide-react';

export const KIND_LABEL: Record<string, string> = {
  lesson: 'Lesson',
  material: 'Material',
  practice: 'Practice',
  quest: 'Quest',
  quiz: 'Quiz',
  replay: 'Replay',
};

const ICONS: Record<string, LucideIcon> = {
  lesson: BookOpen,
  material: FileText,
  practice: Dumbbell,
  quest: Swords,
  quiz: ListChecks,
  replay: PlayCircle,
};

export function ItemKindIcon({
  kind,
  className,
}: {
  kind: string;
  className?: string;
}) {
  const Icon = ICONS[kind] ?? BookOpen;
  return <Icon className={className ?? 'h-4 w-4'} aria-hidden />;
}
