/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Quiz {
  id: number;
  question: string;
  options: string[];
  answer: number; // 1, 2, 3 のいずれか
  explanation: string;
}

export interface Stage {
  id: string;
  name: string;
  description: string;
  themeColor: string;
  bgGradient: string;
  bgDecorativeClasses: string;
  quizzes: Quiz[];
}
