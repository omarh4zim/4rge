void fourgeChecks(FourgeT t) {
  t.check('The screen starts at Count: 0', () async {
    t.expectText('Count: 0');
  });
  t.check('Pressing Add one shows Count: 1', () async {
    await t.tap('Add one');
    t.expectText('Count: 1');
  });
}
