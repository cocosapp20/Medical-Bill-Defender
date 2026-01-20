// Medical Bill Defender - Prisma Stub
// Stub for Prisma client when database is not set up
// This allows the code to build and run without a database connection

// Stub that returns null/empty for all queries
/* eslint-disable @typescript-eslint/no-explicit-any */
const nullQueryHandler = {
  findUnique: async (_args?: any): Promise<any> => null,
  findFirst: async (_args?: any): Promise<any> => null,
  findMany: async (_args?: any): Promise<any[]> => [],
  create: async (_args?: any): Promise<any> => ({}),
  update: async (_args?: any): Promise<any> => ({}),
  delete: async (_args?: any): Promise<any> => ({}),
  upsert: async (_args?: any): Promise<any> => ({}),
  count: async (_args?: any): Promise<number> => 0,
};
/* eslint-enable @typescript-eslint/no-explicit-any */

export const prisma = {
  hospital: nullQueryHandler,
  bill: nullQueryHandler,
  billLineItem: nullQueryHandler,
  analysis: nullQueryHandler,
  letter: nullQueryHandler,
  user: nullQueryHandler,
  cptCode: nullQueryHandler,
  hospitalCharityPolicy: nullQueryHandler,
  hospitalPrice: nullQueryHandler,
  procedurePrice: nullQueryHandler,
  ncciEdit: nullQueryHandler,
  medicareFee: nullQueryHandler,
};
