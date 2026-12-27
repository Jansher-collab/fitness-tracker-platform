import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExerciseLibraryPage } from '../pages/ExerciseLibraryPage';
import { userDataService } from '../../../services/userDataService';

vi.mock('../../../services/userDataService', () => ({
  userDataService: {
    getExercises: vi.fn(),
    getWorkoutRecords: vi.fn(),
    createWorkout: vi.fn(),
    updateWorkout: vi.fn(),
  },
}));

describe('ExerciseLibraryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(userDataService.getWorkoutRecords).mockResolvedValue([]);
  });

  it('renders professional exercise card images even when metadata.imageUrl is missing and falls back on error', async () => {
    vi.mocked(userDataService.getExercises).mockResolvedValue([
      {
        _id: 'ex-1',
        name: 'Barbell Back Squat',
        description: 'Compound lower body lift.',
        metadata: {
          category: 'Strength',
          muscleGroup: 'Legs',
          difficulty: 'Intermediate',
          equipment: 'Barbell',
        },
      },
      {
        _id: 'ex-2',
        name: 'Custom Plank',
        description: 'Core stability hold.',
        metadata: {
          category: 'Core',
          muscleGroup: 'Core',
          difficulty: 'Beginner',
          equipment: 'Bodyweight',
          imageUrl: 'https://example.invalid/broken-exercise.jpg',
        },
      },
    ]);

    render(<ExerciseLibraryPage />);

    const squatImg = (await screen.findByAltText('Barbell Back Squat')) as HTMLImageElement;
    expect(squatImg.src).toContain('https://images.unsplash.com/');

    const plankImg = screen.getByAltText('Custom Plank') as HTMLImageElement;
    expect(plankImg.src).toContain('broken-exercise.jpg');

    fireEvent.error(plankImg);
    expect(plankImg.src).toContain('/images/fitness-fallback.svg');
  });
});
