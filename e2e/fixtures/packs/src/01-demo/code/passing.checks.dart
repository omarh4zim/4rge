void fourgeChecks(FourgeT t) {
  t.check('Keeps the grades that are 50 or more, in order', () {
    t.expectEq(passing([40, 75, 50]), [75, 50]);
  });
  t.check('A list with no passing grade gives an empty list', () {
    t.expectEq(passing([10, 49]), <int>[]);
  });
  t.check('main prints the passing grades', () {
    t.expectLine('[75, 50]');
  });
}
