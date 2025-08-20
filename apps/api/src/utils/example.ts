// Example utility: keep helpers pure and side-effect free.
//
// import { z } from 'zod';
//
// // Validate inputs at the boundary of the util if it's broadly reusable.
// const SumInput = z.tuple([z.number(), z.number()]);
//
// /**
//  * Adds two numbers safely. Example of a tiny, pure util.
//  */
// export function add(a: number, b: number): number {
//   // Optionally validate in callers for performance; shown here for example only.
//   SumInput.parse([a, b]);
//   return a + b;
// }
//
// // Example of formatting util (keep locale awareness in callers or pass as arg)
// export function formatCents(cents: number): string {
//   const dollars = cents / 100;
//   return dollars.toFixed(2);
// }
//
// // Testing (place in __tests__/ near callers or here under utils/__tests__)
// // import { describe, it, expect } from '@jest/globals';
// // describe('utils/example', () => {
// //   it('add', () => {
// //     expect(add(2, 3)).toBe(5);
// //   });
// //   it('formatCents', () => {
// //     expect(formatCents(12345)).toBe('123.45');
// //   });
// // });
