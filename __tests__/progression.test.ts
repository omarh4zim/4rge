import { describe, it, expect } from 'vitest';
import { calculateQuestStatus, buildCompletedQuestSlugs, calculateCompletionPercentage } from '../lib/progression';

describe('Progression Logic', () => {
  describe('buildCompletedQuestSlugs', () => {
    it('returns a set of slugs for completed quest IDs', () => {
      const quests = [
        { id: 'uuid-1', slug: 'quest-1' },
        { id: 'uuid-2', slug: 'quest-2' },
        { id: 'uuid-3', slug: 'quest-3' },
      ];
      const completedQuestIds = new Set(['uuid-1', 'uuid-3']);
      const slugs = buildCompletedQuestSlugs(quests, completedQuestIds);
      
      expect(slugs.has('quest-1')).toBe(true);
      expect(slugs.has('quest-2')).toBe(false);
      expect(slugs.has('quest-3')).toBe(true);
    });
  });

  describe('calculateQuestStatus', () => {
    it('marks a quest as completed if its slug is in completedQuestSlugs', () => {
      const quest = { slug: 'quest-1', prerequisite_id: null };
      const completed = new Set(['quest-1']);
      
      const status = calculateQuestStatus(quest, completed);
      expect(status.isCompleted).toBe(true);
      expect(status.isLocked).toBe(false);
      expect(status.isActive).toBe(false);
    });

    it('marks a quest as active if it is not completed and has no prerequisite', () => {
      const quest = { slug: 'quest-1', prerequisite_id: null };
      const completed = new Set<string>();
      
      const status = calculateQuestStatus(quest, completed);
      expect(status.isCompleted).toBe(false);
      expect(status.isLocked).toBe(false);
      expect(status.isActive).toBe(true);
    });

    it('marks a quest as locked if prerequisite is not completed', () => {
      const quest = { slug: 'quest-2', prerequisite_id: 'quest-1' };
      const completed = new Set<string>();
      
      const status = calculateQuestStatus(quest, completed);
      expect(status.isCompleted).toBe(false);
      expect(status.isLocked).toBe(true);
      expect(status.isActive).toBe(false);
    });

    it('marks a quest as active if prerequisite is completed', () => {
      const quest = { slug: 'quest-2', prerequisite_id: 'quest-1' };
      const completed = new Set(['quest-1']);
      
      const status = calculateQuestStatus(quest, completed);
      expect(status.isCompleted).toBe(false);
      expect(status.isLocked).toBe(false);
      expect(status.isActive).toBe(true);
    });
  });

  describe('calculateCompletionPercentage', () => {
    it('returns 0 when there are no quests', () => {
      expect(calculateCompletionPercentage(0, 0)).toBe(0);
    });

    it('calculates the correct rounded percentage', () => {
      expect(calculateCompletionPercentage(4, 1)).toBe(25);
      expect(calculateCompletionPercentage(3, 1)).toBe(33);
      expect(calculateCompletionPercentage(3, 2)).toBe(67);
      expect(calculateCompletionPercentage(5, 5)).toBe(100);
    });
  });
});
