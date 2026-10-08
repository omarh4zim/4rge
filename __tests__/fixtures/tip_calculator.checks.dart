void fourgeChecks(FourgeT t) {
  t.check('Empty fields show "Please fill all fields"', () async {
    await t.tap('CALCULATE');
    t.expectText('Please fill all fields');
  });
  t.check('A 100 bill with a 10% tip shows 110', () async {
    await t.enterText('Bill amount', '100');
    await t.enterText('Tip %', '10');
    await t.tap('CALCULATE');
    t.expectText('110');
  });
}
