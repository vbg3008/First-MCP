// Fibonacci series generator
function fibonacci(n) {
  if (n < 0) {
    throw new Error("Input must be a non-negative integer.");
  }

  const sequence = [0, 1];
  for (let i = 2; i <= n; i++) {
    sequence[i] = sequence[i - 1] + sequence[i - 2];
  }

  return sequence.slice(0, n + 1);
}

// Example usage:
console.log(fibonacci(0)); // [0]
console.log(fibonacci(1)); // [0, 1]
console.log(fibonacci(5)); // [0, 1, 1, 2, 3, 5]
console.log(fibonacci(10)); // [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55]
