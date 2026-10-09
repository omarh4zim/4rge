List<int> passing(List<int> grades) {
  return grades.where((g) => g >= 50).toList();
}

void main() {
  print(passing([40, 75, 50]));
}
