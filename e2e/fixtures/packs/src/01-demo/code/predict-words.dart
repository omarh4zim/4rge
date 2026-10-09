void main() {
  var words = ['hi', 'hello', 'yo', 'hey'];
  print(words.where((w) => w.length > 2).toList());
}
