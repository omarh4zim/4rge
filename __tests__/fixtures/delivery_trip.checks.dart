void fourgeChecks(FourgeT t) {
  t.check('A negative distance becomes 0', () {
    final trip = DeliveryTrip('X', -5, 3);
    t.expectEq(trip.distance, 0);
  });
  t.check('isLongTrip is true at 20 km and false below', () {
    t.expectTrue(isLongTrip(DeliveryTrip('A', 20, 1)), 'A 20 km trip should be long.');
    t.expectFalse(isLongTrip(DeliveryTrip('B', 19.5, 1)), 'A 19.5 km trip should not be long.');
  });
  t.check('calculateTotalFees adds every trip', () {
    t.expectClose(calculateTotalFees([DeliveryTrip('A', 10, 2), DeliveryTrip('B', 4, 1)]), 10);
  });
  t.check('main prints the long trips and the total', () {
    // In the browser a whole-number double prints without ".0" (25, not 25.0).
    t.expectOutputContains('University - 25 km - 24.5');
    // The handout says 75.5, but its own code totals 17.5 + 24.5 + 30 + 11 = 83.
    t.expectOutputContains('Total cost of all trips: 83');
  });
}
