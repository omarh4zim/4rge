export function calculateQuestStatus(
  quest: { slug: string; prerequisite_id: string | null },
  completedQuestSlugs: Set<string>
) {
  const isCompleted = completedQuestSlugs.has(quest.slug);
  const isLocked = quest.prerequisite_id !== null && !completedQuestSlugs.has(quest.prerequisite_id);
  const isActive = !isLocked && !isCompleted;
  
  return { isCompleted, isLocked, isActive };
}

export function buildCompletedQuestSlugs(
  quests: { id: string; slug: string }[],
  completedQuestIds: Set<string>
): Set<string> {
  return new Set(
    quests.filter(q => completedQuestIds.has(q.id)).map(q => q.slug)
  );
}

export function calculateCompletionPercentage(totalQuests: number, completedCount: number): number {
  return totalQuests > 0 ? Math.round((completedCount / totalQuests) * 100) : 0;
}
