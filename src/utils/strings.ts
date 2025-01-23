export function getGender(input: string | null | undefined): string {
  if (!input || input.length < 2) {
    return '';
  }

  const secondLastChar = input[input.length - 2];
  const secondLastDigit = parseInt(secondLastChar, 10);

  if (isNaN(secondLastDigit)) {
    return '';
  }

  return secondLastDigit % 2 === 1 ? '男' : '女';
}
