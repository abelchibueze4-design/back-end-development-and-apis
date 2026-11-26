function isPrime(num) {
  // Whole numbers less than or equal to 1, or non-integers, are not prime
  if (typeof num !== 'number' || !Number.isInteger(num) || num <= 1) {
    return false;
  }

  // 2 is the only even prime number
  if (num === 2) {
    return true;
  }

  // Eliminate other even numbers
  if (num % 2 === 0) {
    return false;
  }

  // Check odd divisors up to the square root of num
  const limit = Math.sqrt(num);
  for (let i = 3; i <= limit; i += 2) {
    if (num % i === 0) {
      return false;
    }
  }

  return true;
}

module.exports = { isPrime };