-- Phase 6: Quests Schema and Seed Data

CREATE TABLE IF NOT EXISTS public.quests (
  id TEXT PRIMARY KEY, -- a slug like 'hello-flutter'
  title TEXT NOT NULL,
  description TEXT,
  level INTEGER NOT NULL,
  module TEXT NOT NULL, -- e.g., 'flutter-foundations'
  order_in_module INTEGER NOT NULL,
  prerequisite_id TEXT REFERENCES public.quests(id),
  xp_bounty INTEGER NOT NULL DEFAULT 20,
  starter_code TEXT NOT NULL,
  instructions_md TEXT NOT NULL,
  test_code TEXT NOT NULL, -- The actual dart test suite
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Quests are viewable by everyone" 
ON public.quests FOR SELECT 
USING (true);

-- Seed Data for Track A (Logic Quests)
INSERT INTO public.quests (id, title, description, level, module, order_in_module, prerequisite_id, xp_bounty, starter_code, instructions_md, test_code)
VALUES 
('quest-1', 'Dart Foundations: Evens', 'Learn to sum even numbers in a list.', 1, 'dart-foundations', 1, NULL, 20, 
'int sumEvens(List<int> numbers) {
  // TODO: Implement the sum of all even numbers
  return 0;
}', 
'# Task: Sum of Evens

Welcome to Track A! In this quest, you will write pure Dart logic.

### Instructions
1. Implement the `sumEvens` function.
2. It should return the sum of all even numbers in the list.

> **Hint:** Use the modulo operator `%` to check for even numbers (e.g., `n % 2 == 0`).',
'import ''package:test/test.dart'';
import ''../lib/solution.dart'';

void main() {
  test(''returns 0 for empty list'', () {
    expect(sumEvens([]), equals(0));
  });
  
  test(''sums only even numbers'', () {
    expect(sumEvens([1, 2, 3, 4, 5, 6]), equals(12));
  });
  
  test(''handles all odds'', () {
    expect(sumEvens([1, 3, 5]), equals(0));
  });
}'),

('quest-2', 'Dart Foundations: Max', 'Find the maximum value.', 1, 'dart-foundations', 2, 'quest-1', 35, 
'int findMax(List<int> numbers) {
  return numbers[0];
}', 
'# Task: Maximum Value

### Instructions
1. Find and return the maximum value in the list.',
'import ''package:test/test.dart'';
import ''../lib/solution.dart'';

void main() {
  test(''finds max'', () {
    expect(findMax([1, 9, 2]), equals(9));
  });
}')
ON CONFLICT (id) DO UPDATE 
SET 
  title = EXCLUDED.title,
  starter_code = EXCLUDED.starter_code,
  instructions_md = EXCLUDED.instructions_md,
  test_code = EXCLUDED.test_code;
