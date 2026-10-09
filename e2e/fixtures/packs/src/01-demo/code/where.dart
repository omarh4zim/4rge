void main() {
  var nums = [3, 8, 1, 9];
  var big = nums.where((n) => n > 5).toList();
  print(big);
}
