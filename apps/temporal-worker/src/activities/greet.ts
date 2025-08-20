export async function greet(name: string): Promise<string> {
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new Error('Invalid name');
  }
  return `Hello, ${name}!`;
}
