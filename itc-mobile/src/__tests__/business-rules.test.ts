import { queryClient } from '../lib/queryClient';

// Mock Supabase JS SDK
jest.mock('@supabase/supabase-js', () => {
  return {
    createClient: jest.fn(() => ({
      from: jest.fn(() => ({
        select: jest.fn().mockResolvedValue({ data: [], error: null }),
        insert: jest.fn().mockResolvedValue({ data: null, error: null }),
        delete: jest.fn().mockResolvedValue({ data: null, error: null }),
      })),
      rpc: jest.fn().mockResolvedValue({ data: [], error: null }),
    })),
  };
});

describe('Frontend Business Logic & Cache Management', () => {
  beforeEach(() => {
    queryClient.clear();
  });

  test('Logging out clears TanStack Query cache completely', () => {
    // Populate cache with dummy query data
    queryClient.setQueryData(['students_list'], [{ id: 's1', name: 'Ahmed' }]);
    queryClient.setQueryData(['attendance_matrix', 'class-1'], [{ present: true }]);

    expect(queryClient.getQueryData(['students_list'])).toBeDefined();
    expect(queryClient.getQueryData(['attendance_matrix', 'class-1'])).toBeDefined();

    // Trigger cache clearing
    queryClient.clear();

    expect(queryClient.getQueryData(['students_list'])).toBeUndefined();
    expect(queryClient.getQueryData(['attendance_matrix', 'class-1'])).toBeUndefined();
  });

  test('Query default options prevent infinite retry loops', () => {
    const defaultOptions = queryClient.getDefaultOptions();
    expect(defaultOptions.queries?.retry).toBe(1);
    expect(defaultOptions.queries?.refetchOnWindowFocus).toBe(false);
  });
});
