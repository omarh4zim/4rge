void fourgeChecks(FourgeT t) {
  t.check('Greets the name typed in', () {
    t.expectLine('Hello, Sara!');
  });
}
