class DeliveryTrip {
  String destination;
  double _distance = 0;
  double deliveryFee;

  DeliveryTrip(this.destination, double distance, this.deliveryFee) {
    this.distance = distance;
  }

  double get distance => _distance;

  set distance(double value) {
    if (value >= 0) {
      _distance = value;
    } else {
      _distance = 0;
    }
  }

  double totalCost() {
    return deliveryFee + (distance * 0.5);
  }
}

bool isLongTrip(DeliveryTrip trip) => trip.distance >= 20;

List<DeliveryTrip> findLongTrips(List<DeliveryTrip> trips) {
  List<DeliveryTrip> longTrips = [];
  trips.forEach((trip) {
    if (isLongTrip(trip)) {
      longTrips.add(trip);
    }
  });
  return longTrips;
}

double calculateTotalFees(List<DeliveryTrip> trips) {
  double total = 0;
  trips.forEach((trip) {
    total += trip.totalCost();
  });
  return total;
}

void printTrips(List<DeliveryTrip> trips) {
  trips.forEach((trip) {
    print('${trip.destination} - ${trip.distance} km - ${trip.totalCost()}');
  });
}

void main() {
  DeliveryTrip trip1 = DeliveryTrip('Airport', 15, 10);
  DeliveryTrip trip2 = DeliveryTrip('University', 25, 12);
  DeliveryTrip trip3 = DeliveryTrip('Hospital', 30, 15);
  DeliveryTrip trip4 = DeliveryTrip('Library', 8, 7);
  List<DeliveryTrip> trips = [trip1, trip2, trip3, trip4];
  List<DeliveryTrip> longTrips = findLongTrips(trips);
  print('Long trips:');
  printTrips(longTrips);
  double total = calculateTotalFees(trips);
  print('Total cost of all trips: $total');
}
