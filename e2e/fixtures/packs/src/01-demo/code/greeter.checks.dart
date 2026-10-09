void fourgeChecks(FourgeT t) {
  t.check('There is a TextField with the hint "Your name"', () async {
    t.expectWidget<TextField>();
  });
  t.check('Typing Sara and pressing Greet shows "Hello, Sara!"', () async {
    await t.enterText('Your name', 'Sara');
    await t.tap('Greet');
    t.expectText('Hello, Sara!');
  });
}
