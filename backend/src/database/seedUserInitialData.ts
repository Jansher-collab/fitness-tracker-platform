import { UsersModel } from '../modules/users/models/users.model';
import { ExercisesModel } from '../modules/exercises/models/exercises.model';
import { FoodModel } from '../modules/food/models/food.model';
import { ChallengesModel } from '../modules/challenges/models/challenges.model';
import { AchievementsModel } from '../modules/achievements/models/achievements.model';
import { WorkoutsModel } from '../modules/workouts/models/workouts.model';
import { WaterModel } from '../modules/water/models/water.model';
import { SleepModel } from '../modules/sleep/models/sleep.model';
import { NutritionModel } from '../modules/nutrition/models/nutrition.model';
import { ProgressModel } from '../modules/progress/models/progress.model';
import { GoalsModel } from '../modules/goals/models/goals.model';
import { CommunityModel } from '../modules/community/models/community.model';
import { NotificationsModel } from '../modules/notifications/models/notifications.model';
import { SubscriptionsModel } from '../modules/subscriptions/models/subscriptions.model';
import { PaymentsModel } from '../modules/payments/models/payments.model';
import { AppointmentsModel } from '../modules/appointments/models/appointments.model';
import { MealsModel } from '../modules/meals/models/meals.model';
import { MessagesModel } from '../modules/messages/models/messages.model';
import { ReviewsModel } from '../modules/reviews/models/reviews.model';
import { TrainersModel } from '../modules/trainers/models/trainers.model';
import { hashPassword } from '../utils/password';
import { logger } from '../utils/logger';

export async function seedUserInitialData(): Promise<void> {
  try {
    // 1. Seed Default Test User if not exists
    let testUser = await UsersModel.findOne({ email: 'user@fitnesstracker.local' });
    if (!testUser) {
      const hashedPassword = await hashPassword('User@Fitness2026!');
      testUser = await UsersModel.create({
        fullName: 'Alex Rivera',
        name: 'Alex Rivera',
        email: 'user@fitnesstracker.local',
        password: hashedPassword,
        role: 'user',
        gender: 'male',
        dateOfBirth: new Date('1996-05-15'),
        height: 178,
        weight: 76,
        fitnessLevel: 'intermediate',
        fitnessGoals: ['Muscle Building', 'Weight Loss', 'Endurance'],
        termsConsent: true,
        privacyConsent: true,
        isEmailVerified: true,
        status: 'active',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        metadata: {
          bio: 'Fitness enthusiast dedicated to balanced strength training, clean eating, and marathon prep.',
          phone: '+1 (555) 234-5678',
          city: 'Austin, TX',
          tier: 'Premium',
          referralCode: 'FIT-ALEX-2026',
        },
      });
      logger.info(`[User Seeding] Seeded default test user: user@fitnesstracker.local`);
    }

    const userId = testUser._id.toString();

    // 2. Seed Certified Trainers
    let trainerMarcus = await UsersModel.findOne({ email: 'trainer.marcus@fitnesstracker.local' });
    if (!trainerMarcus) {
      const trainerPassword = await hashPassword('Trainer@Marcus2026!');
      trainerMarcus = await UsersModel.create({
        fullName: 'Marcus Vance',
        name: 'Marcus Vance',
        email: 'trainer.marcus@fitnesstracker.local',
        password: trainerPassword,
        role: 'trainer',
        title: 'CSCS - Strength & Hypertrophy Specialist',
        description: 'Elite Strength & Conditioning coach with 9+ years experience preparing collegiate athletes and dedicated lifters.',
        trainerStatus: 'approved',
        status: 'active',
        isEmailVerified: true,
        termsConsent: true,
        privacyConsent: true,
        avatar: 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?w=150&auto=format&fit=crop&q=80',
        metadata: {
          specialties: ['Hypertrophy', 'Strength Training', 'Olympic Lifting', 'Powerlifting'],
          experienceYears: 9,
          rating: 4.9,
          reviewsCount: 52,
          hourlyRate: 45,
          location: 'Metro Gym & Virtual',
        },
      });
    }

    let trainerSarah = await UsersModel.findOne({ email: 'trainer.sarah@fitnesstracker.local' });
    if (!trainerSarah) {
      const trainerPassword = await hashPassword('Trainer@Sarah2026!');
      trainerSarah = await UsersModel.create({
        fullName: 'Sarah Jenkins',
        name: 'Sarah Jenkins',
        email: 'trainer.sarah@fitnesstracker.local',
        password: trainerPassword,
        role: 'trainer',
        title: 'NASM-CPT - Nutrition & Body Recomposition Coach',
        description: 'Specializes in sustainable fat loss, metabolic conditioning, and tailored dietary planning for busy professionals.',
        trainerStatus: 'approved',
        status: 'active',
        isEmailVerified: true,
        termsConsent: true,
        privacyConsent: true,
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
        metadata: {
          specialties: ['Fat Loss', 'Functional Fitness', 'Macro Coaching', 'Mobility'],
          experienceYears: 7,
          rating: 5.0,
          reviewsCount: 44,
          hourlyRate: 50,
          location: 'Wellness Studio & Virtual',
        },
      });
    }

    // 3. Seed Master Exercises
    const exercisesCount = await ExercisesModel.countDocuments();
    if (exercisesCount === 0) {
      const exercisesList = [
        {
          name: 'Barbell Bench Press',
          title: 'Barbell Bench Press',
          description: 'Foundational compound push exercise targeting pectoralis major, anterior deltoids, and triceps brachii.',
          status: 'active',
          metadata: {
            category: 'Strength',
            muscleGroup: 'Chest',
            difficulty: 'Intermediate',
            equipment: 'Barbell',
            caloriesPerMin: 8.5,
            imageUrl: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=800&q=80',
            instructions: [
              'Lie back on flat bench with eyes directly under the racked bar.',
              'Grip bar with hands slightly wider than shoulder width.',
              'Unrack bar, lower smoothly to sternum keeping elbows at a 45-degree angle.',
              'Press bar upward forcefully until elbows lock out.',
            ],
          },
        },
        {
          name: 'Incline Dumbbell Press',
          title: 'Incline Dumbbell Press',
          description: 'Targets clavicular head of the pectorals with enhanced stabilizer recruitment.',
          status: 'active',
          metadata: {
            category: 'Strength',
            muscleGroup: 'Chest',
            difficulty: 'Intermediate',
            equipment: 'Dumbbells',
            caloriesPerMin: 7.5,
            imageUrl: 'https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=800&q=80',
            instructions: [
              'Set incline bench between 30 to 45 degrees.',
              'Hold dumbbells at chest level with palms facing forward.',
              'Press weights upward together until arms extend over shoulders.',
              'Lower with controlled 3-second descent.',
            ],
          },
        },
        {
          name: 'Barbell Back Squat',
          title: 'Barbell Back Squat',
          description: 'King of lower-body compounds developing quadriceps, hamstrings, gluteus maximus, and core.',
          status: 'active',
          metadata: {
            category: 'Strength',
            muscleGroup: 'Legs',
            difficulty: 'Advanced',
            equipment: 'Barbell',
            caloriesPerMin: 11.0,
            imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80',
            instructions: [
              'Rest barbell across upper trapezius with hands securing the bar.',
              'Feet shoulder-width apart with toes turned slightly outward.',
              'Hinge at hips and knees simultaneously, descending until thighs are parallel to floor.',
              'Drive through heels back to full upright extension.',
            ],
          },
        },
        {
          name: 'Romanian Deadlift (RDL)',
          title: 'Romanian Deadlift (RDL)',
          description: 'Premier posterior chain movement emphasizing hamstring hypertrophy and hip hinge mechanics.',
          status: 'active',
          metadata: {
            category: 'Strength',
            muscleGroup: 'Legs',
            difficulty: 'Intermediate',
            equipment: 'Barbell',
            caloriesPerMin: 9.0,
            imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80',
            instructions: [
              'Stand upright holding barbell at thighs with pronated grip.',
              'Maintain soft knee bend and push hips backward as bar travels down shins.',
              'Descend until feeling deep hamstring stretch while keeping neutral spine.',
              'Drive hips forward to return to standing position.',
            ],
          },
        },
        {
          name: 'Pull-Ups',
          title: 'Pull-Ups',
          description: 'Classic vertical pulling bodyweight compound building latissimus dorsi, rhomboids, and biceps.',
          status: 'active',
          metadata: {
            category: 'Strength',
            muscleGroup: 'Back',
            difficulty: 'Intermediate',
            equipment: 'Bodyweight',
            caloriesPerMin: 9.5,
            imageUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=800&q=80',
            instructions: [
              'Grip pull-up bar with overhand grip wider than shoulder width.',
              'Depress scapulae and pull chest upward toward bar.',
              'Clear chin over bar smoothly without swinging legs.',
              'Lower under control to full dead-hang stretch.',
            ],
          },
        },
        {
          name: 'Barbell Bent-Over Row',
          title: 'Barbell Bent-Over Row',
          description: 'Horizontal pulling exercise adding dense thickness to middle and upper back musculature.',
          status: 'active',
          metadata: {
            category: 'Strength',
            muscleGroup: 'Back',
            difficulty: 'Intermediate',
            equipment: 'Barbell',
            caloriesPerMin: 8.5,
            imageUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=800&q=80',
            instructions: [
              'Hinge forward at 45 degrees holding barbell with knees slightly bent.',
              'Pull bar towards lower abdomen driving elbows back past torso.',
              'Squeeze shoulder blades tightly at top of contraction.',
              'Lower bar under control.',
            ],
          },
        },
        {
          name: 'Overhead Dumbbell Press',
          title: 'Overhead Dumbbell Press',
          description: 'Vertical shoulder press building broad deltoids, triceps, and core stabilization.',
          status: 'active',
          metadata: {
            category: 'Strength',
            muscleGroup: 'Shoulders',
            difficulty: 'Beginner',
            equipment: 'Dumbbells',
            caloriesPerMin: 7.0,
            imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80',
            instructions: [
              'Hold dumbbells at shoulder height with palms facing forward.',
              'Press weights straight overhead until elbows lock.',
              'Lower smoothly back to ear level.',
            ],
          },
        },
        {
          name: 'Dumbbell Lateral Raises',
          title: 'Dumbbell Lateral Raises',
          description: 'Isolation movement targeting lateral deltoid head for shoulder width and aesthetic V-taper.',
          status: 'active',
          metadata: {
            category: 'Strength',
            muscleGroup: 'Shoulders',
            difficulty: 'Beginner',
            equipment: 'Dumbbells',
            caloriesPerMin: 5.5,
            imageUrl: 'https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=800&q=80',
            instructions: [
              'Stand upright with dumbbells at sides and slight forward lean.',
              'Raise dumbbells out to sides until parallel to floor.',
              'Maintain slight elbow bend and pour pinkies slightly at peak.',
              'Lower slowly without swinging.',
            ],
          },
        },
        {
          name: 'Hanging Leg Raises',
          title: 'Hanging Leg Raises',
          description: 'Challenging core movement developing rectus abdominis, hip flexors, and grip strength.',
          status: 'active',
          metadata: {
            category: 'Core',
            muscleGroup: 'Core',
            difficulty: 'Intermediate',
            equipment: 'Bodyweight',
            caloriesPerMin: 7.0,
            imageUrl: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80',
            instructions: [
              'Hang from pull-up bar with arms straight.',
              'Keep legs straight or slightly bent and raise feet to hip level.',
              'Curl pelvis upward at top to maximize abdominal contraction.',
              'Lower with control without swinging.',
            ],
          },
        },
        {
          name: 'HIIT Treadmill Sprints',
          title: 'HIIT Treadmill Sprints',
          description: 'High intensity cardiovascular intervals boosting VO2 max and caloric expenditure.',
          status: 'active',
          metadata: {
            category: 'HIIT',
            muscleGroup: 'Full Body',
            difficulty: 'Advanced',
            equipment: 'Machine',
            caloriesPerMin: 14.0,
            imageUrl: 'https://images.unsplash.com/photo-1550345332-09e3ac987658?auto=format&fit=crop&w=800&q=80',
            instructions: [
              'Warm up for 3 minutes at moderate jog.',
              'Sprint at 90-95% maximal effort for 30 seconds.',
              'Rest or slow walk for 60 seconds.',
              'Repeat for 8 to 10 cycles.',
            ],
          },
        },
      ];

      await ExercisesModel.insertMany(exercisesList);
      logger.info(`[Exercises Seeding] Seeded ${exercisesList.length} master exercises`);
    }

    // 4. Seed Master Food Items
    const foodsCount = await FoodModel.countDocuments();
    if (foodsCount === 0) {
      const foodsList = [
        {
          name: 'Grilled Chicken Breast',
          title: 'Grilled Chicken Breast',
          description: 'Ultra-lean poultry protein staple for muscle repair and recovery.',
          status: 'active',
          metadata: {
            category: 'Proteins',
            servingSize: '100g cooked',
            calories: 165,
            protein: 31,
            carbs: 0,
            fat: 3.6,
            fiber: 0,
          },
        },
        {
          name: 'Wild Atlantic Salmon Fillet',
          title: 'Wild Atlantic Salmon Fillet',
          description: 'Premium fish rich in high-quality protein and heart-healthy Omega-3 fatty acids.',
          status: 'active',
          metadata: {
            category: 'Proteins',
            servingSize: '100g cooked',
            calories: 208,
            protein: 20,
            carbs: 0,
            fat: 13,
            fiber: 0,
          },
        },
        {
          name: 'Rolled Whole Oats',
          title: 'Rolled Whole Oats',
          description: 'Slow-digesting complex carbohydrate packed with beta-glucan fiber.',
          status: 'active',
          metadata: {
            category: 'Grains & Breads',
            servingSize: '50g dry',
            calories: 190,
            protein: 6.5,
            carbs: 33,
            fat: 3.5,
            fiber: 5,
          },
        },
        {
          name: 'Brown Jasmine Rice',
          title: 'Brown Jasmine Rice',
          description: 'Nutrient-dense whole grain carbohydrate providing sustained workout energy.',
          status: 'active',
          metadata: {
            category: 'Grains & Breads',
            servingSize: '150g cooked',
            calories: 165,
            protein: 3.5,
            carbs: 35,
            fat: 1.2,
            fiber: 2.5,
          },
        },
        {
          name: 'Pasture-Raised Eggs (2 Large)',
          title: 'Pasture-Raised Eggs (2 Large)',
          description: 'Complete bioavailable protein source loaded with choline and healthy fats.',
          status: 'active',
          metadata: {
            category: 'Dairy & Eggs',
            servingSize: '2 large eggs (100g)',
            calories: 140,
            protein: 12,
            carbs: 1,
            fat: 10,
            fiber: 0,
          },
        },
        {
          name: 'Greek Yogurt 0% Plain',
          title: 'Greek Yogurt 0% Plain',
          description: 'Thick, creamy strained yogurt containing gut-friendly probiotics and casein protein.',
          status: 'active',
          metadata: {
            category: 'Dairy & Eggs',
            servingSize: '170g container',
            calories: 100,
            protein: 18,
            carbs: 6,
            fat: 0,
            fiber: 0,
          },
        },
        {
          name: 'Whey Protein Isolate',
          title: 'Whey Protein Isolate',
          description: 'Fast-absorbing post-workout protein powder for rapid muscle protein synthesis.',
          status: 'active',
          metadata: {
            category: 'Proteins',
            servingSize: '1 scoop (30g)',
            calories: 120,
            protein: 25,
            carbs: 2,
            fat: 1,
            fiber: 0,
          },
        },
        {
          name: 'Hass Avocado',
          title: 'Hass Avocado',
          description: 'Monounsaturated fat powerhouse with potassium, vitamin E, and dietary fiber.',
          status: 'active',
          metadata: {
            category: 'Snacks & Healthy Fats',
            servingSize: 'Half avocado (75g)',
            calories: 120,
            protein: 1.5,
            carbs: 6,
            fat: 11,
            fiber: 5,
          },
        },
        {
          name: 'Steamed Fresh Broccoli',
          title: 'Steamed Fresh Broccoli',
          description: 'Cruciferous vegetable rich in sulforaphane, vitamin C, and micronutrients.',
          status: 'active',
          metadata: {
            category: 'Vegetables',
            servingSize: '100g steamed',
            calories: 35,
            protein: 2.8,
            carbs: 7,
            fat: 0.4,
            fiber: 2.6,
          },
        },
        {
          name: 'Fresh Organic Banana',
          title: 'Fresh Organic Banana',
          description: 'Fast-digesting pre-workout carbohydrate packed with potassium and natural fructose.',
          status: 'active',
          metadata: {
            category: 'Fruits',
            servingSize: '1 medium banana (118g)',
            calories: 105,
            protein: 1.3,
            carbs: 27,
            fat: 0.3,
            fiber: 3.1,
          },
        },
      ];

      await FoodModel.insertMany(foodsList);
      logger.info(`[Food Seeding] Seeded ${foodsList.length} food database items`);
    }

    // 5. Seed Challenges
    const challengesCount = await ChallengesModel.countDocuments();
    if (challengesCount === 0) {
      const challengesList = [
        {
          name: '30-Day Core Crusher',
          title: '30-Day Core Crusher',
          description: 'Commit to 10 minutes of targeted abdominal and core endurance training every day for 30 consecutive days.',
          status: 'active',
          metadata: {
            category: 'Core',
            difficulty: 'Intermediate',
            startDate: '2026-11-01',
            endDate: '2026-11-30',
            daysRemaining: 12,
            participantsCount: 348,
            rewardBadge: 'Core Crusher Gold',
            userProgress: 68,
            isJoined: true,
          },
        },
        {
          name: '10,000 Steps Daily Sprint',
          title: '10,000 Steps Daily Sprint',
          description: 'Hit a minimum of 10,000 steps every single day for two weeks to elevate NEAT and burn calories.',
          status: 'active',
          metadata: {
            category: 'Endurance',
            difficulty: 'Beginner',
            startDate: '2026-11-10',
            endDate: '2026-11-24',
            daysRemaining: 6,
            participantsCount: 512,
            rewardBadge: 'Step Marathoner',
            userProgress: 85,
            isJoined: true,
          },
        },
        {
          name: 'Hydration Hero 7-Day Challenge',
          title: 'Hydration Hero 7-Day Challenge',
          description: 'Drink at least 2.5 Liters of water every day for 7 days to optimize physical and cognitive performance.',
          status: 'active',
          metadata: {
            category: 'Habit',
            difficulty: 'Beginner',
            startDate: '2026-11-15',
            endDate: '2026-11-22',
            daysRemaining: 4,
            participantsCount: 290,
            rewardBadge: 'Hydration Hero',
            userProgress: 90,
            isJoined: true,
          },
        },
      ];

      await ChallengesModel.insertMany(challengesList);
      logger.info(`[Challenges Seeding] Seeded ${challengesList.length} challenges`);
    }

    // 6. Seed Achievements
    const achievementsCount = await AchievementsModel.countDocuments();
    if (achievementsCount === 0) {
      const achievementsList = [
        {
          name: 'First Workout',
          title: 'First Step',
          description: 'Logged your very first workout on the platform.',
          status: 'active',
          metadata: {
            category: 'Workout',
            tier: 'Bronze',
            points: 50,
            icon: 'Dumbbell',
            unlocked: true,
            unlockedDate: '2026-10-15',
          },
        },
        {
          name: 'Consistency King: 7-Day Streak',
          title: '7-Day Streak',
          description: 'Maintained activity or logging consistency for 7 days in a row.',
          status: 'active',
          metadata: {
            category: 'Milestone',
            tier: 'Silver',
            points: 150,
            icon: 'Flame',
            unlocked: true,
            unlockedDate: '2026-11-05',
          },
        },
        {
          name: 'Century Club: 100 Workouts',
          title: 'Century Club',
          description: 'Completed 100 logged workouts across your fitness journey.',
          status: 'active',
          metadata: {
            category: 'Workout',
            tier: 'Gold',
            points: 500,
            icon: 'Trophy',
            unlocked: false,
            progress: 42,
            maxProgress: 100,
          },
        },
        {
          name: 'Goal Crusher: Target Weight',
          title: 'Goal Crusher',
          description: 'Successfully reached a targeted bodyweight or transformation milestone.',
          status: 'active',
          metadata: {
            category: 'Goals',
            tier: 'Gold',
            points: 400,
            icon: 'Target',
            unlocked: false,
            progress: 80,
            maxProgress: 100,
          },
        },
        {
          name: 'Hydration Master',
          title: 'Hydration Master',
          description: 'Logged 30 consecutive days meeting or exceeding your daily water intake goal.',
          status: 'active',
          metadata: {
            category: 'Habit',
            tier: 'Silver',
            points: 200,
            icon: 'Droplets',
            unlocked: true,
            unlockedDate: '2026-11-12',
          },
        },
      ];

      await AchievementsModel.insertMany(achievementsList);
      logger.info(`[Achievements Seeding] Seeded ${achievementsList.length} achievements`);
    }

    // 7. Seed User-Specific Logs for Alex Rivera (Workouts, Water, Sleep, Progress, Goals, Notifications)
    const userWorkoutsCount = await WorkoutsModel.countDocuments({ userId });
    if (userWorkoutsCount === 0) {
      const sampleWorkouts = [
        {
          name: 'Upper Body Hypertrophy',
          title: 'Upper Body Hypertrophy',
          description: 'Chest, shoulders, upper back and arms power workout.',
          userId,
          status: 'completed',
          metadata: {
            category: 'Strength',
            targetMuscle: 'Upper Body',
            durationMinutes: 55,
            difficulty: 'Intermediate',
            scheduledDate: new Date().toISOString().split('T')[0],
            caloriesBurned: 440,
            exercises: [
              { name: 'Barbell Bench Press', sets: 4, reps: 8, weight: 80 },
              { name: 'Incline Dumbbell Press', sets: 3, reps: 10, weight: 26 },
              { name: 'Barbell Bent-Over Row', sets: 4, reps: 8, weight: 70 },
              { name: 'Overhead Dumbbell Press', sets: 3, reps: 10, weight: 20 },
              { name: 'Tricep Rope Pushdowns', sets: 3, reps: 12, weight: 25 },
            ],
          },
        },
        {
          name: 'Lower Body Strength & Core',
          title: 'Lower Body Strength & Core',
          description: 'Quad, hamstring and core stability session.',
          userId,
          status: 'pending',
          metadata: {
            category: 'Strength',
            targetMuscle: 'Legs & Core',
            durationMinutes: 50,
            difficulty: 'Advanced',
            scheduledDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
            caloriesBurned: 520,
            exercises: [
              { name: 'Barbell Back Squat', sets: 4, reps: 6, weight: 110 },
              { name: 'Romanian Deadlift (RDL)', sets: 4, reps: 8, weight: 95 },
              { name: 'Walking Lunges', sets: 3, reps: 12, weight: 16 },
              { name: 'Hanging Leg Raises', sets: 3, reps: 12, weight: 0 },
            ],
          },
        },
      ];
      await WorkoutsModel.insertMany(sampleWorkouts);
    }

    // Seed User Goals
    const userGoalsCount = await GoalsModel.countDocuments({ userId });
    if (userGoalsCount === 0) {
      await GoalsModel.insertMany([
        {
          name: 'Reach 74 kg Bodyweight',
          title: 'Target Bodyweight: 74 kg',
          description: 'Gradual, sustainable fat loss phase preserving lean muscle mass.',
          userId,
          status: 'active',
          metadata: {
            category: 'Weight Loss',
            currentValue: 76.0,
            targetValue: 74.0,
            startValue: 78.5,
            unit: 'kg',
            progressPercentage: 80,
            deadline: '2026-12-31',
          },
        },
        {
          name: 'Complete 4 Weekly Workouts',
          title: 'Weekly Workout Consistency',
          description: 'Consistently hit 4 resistance training sessions per week.',
          userId,
          status: 'active',
          metadata: {
            category: 'Workouts',
            currentValue: 3,
            targetValue: 4,
            unit: 'workouts/week',
            progressPercentage: 75,
            deadline: '2026-11-23',
          },
        },
        {
          name: 'Daily Hydration: 2,500 ml',
          title: 'Daily Water Intake',
          description: 'Stay hydrated for recovery and joint lubrication.',
          userId,
          status: 'active',
          metadata: {
            category: 'Daily Activity',
            currentValue: 1750,
            targetValue: 2500,
            unit: 'ml/day',
            progressPercentage: 70,
            deadline: '2026-11-30',
          },
        },
      ]);
    }

    // Seed User Notifications
    const userNotifsCount = await NotificationsModel.countDocuments({ userId });
    if (userNotifsCount === 0) {
      await NotificationsModel.insertMany([
        {
          name: 'Workout Reminder',
          title: 'Time for Lower Body Strength',
          description: 'Your scheduled Lower Body session is planned for today at 5:30 PM.',
          userId,
          status: 'unread',
          metadata: {
            type: 'workout',
            time: '2 hours ago',
            read: false,
          },
        },
        {
          name: 'Hydration Reminder',
          title: 'Hydration Check: 750 ml remaining',
          description: 'You are at 70% of your daily water goal. Keep up the great pace!',
          userId,
          status: 'unread',
          metadata: {
            type: 'water',
            time: '3 hours ago',
            read: false,
          },
        },
        {
          name: 'Meal-Time Reminder',
          title: 'Log Your Afternoon Snack',
          description: 'Remember to track your post-workout snack to maintain macro targets.',
          userId,
          status: 'read',
          metadata: {
            type: 'meal',
            time: '5 hours ago',
            read: true,
          },
        },
        {
          name: 'Goal Alert',
          title: 'Goal Milestone: 80% Achieved!',
          description: 'You are only 2.0 kg away from your target weight of 74 kg!',
          userId,
          status: 'unread',
          metadata: {
            type: 'goal',
            time: '1 day ago',
            read: false,
          },
        },
      ]);
    }

    // Seed Appointments
    const userAppointmentsCount = await AppointmentsModel.countDocuments({ userId });
    if (userAppointmentsCount === 0 && trainerMarcus) {
      await AppointmentsModel.create({
        name: 'Form Check & Hypertrophy Consultation',
        title: 'Form Check & Hypertrophy Consultation',
        description: '1-on-1 virtual video breakdown of squat and bench mechanics.',
        userId,
        trainerId: trainerMarcus._id.toString(),
        status: 'confirmed',
        metadata: {
          trainerName: trainerMarcus.fullName,
          trainerAvatar: trainerMarcus.avatar,
          date: '2026-11-20',
          timeSlot: '11:00 AM - 12:00 PM',
          sessionType: '1-on-1 Video Consultation',
          notes: 'Focus on knee tracking during heavy squats and shoulder comfort on bench.',
          price: 45,
        },
      });
    }

    // Ensure testUser has trainerId assigned
    if (testUser && trainerMarcus && !testUser.trainerId) {
      testUser.trainerId = trainerMarcus._id as any;
      await testUser.save();
    }

    // Seed Additional Clients Assigned to Trainer Marcus
    let clientElena = await UsersModel.findOne({ email: 'elena.rostova@fitnesstracker.local' });
    if (!clientElena && trainerMarcus) {
      const clientPassword = await hashPassword('Client@Elena2026!');
      clientElena = await UsersModel.create({
        fullName: 'Elena Rostova',
        name: 'Elena Rostova',
        email: 'elena.rostova@fitnesstracker.local',
        password: clientPassword,
        role: 'user',
        gender: 'female',
        dateOfBirth: new Date('1998-03-22'),
        height: 165,
        weight: 61,
        fitnessLevel: 'intermediate',
        fitnessGoals: ['Fat Loss', 'Mobility', 'Core Strength'],
        trainerId: trainerMarcus._id as any,
        termsConsent: true,
        privacyConsent: true,
        isEmailVerified: true,
        status: 'active',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
        metadata: {
          bio: 'Graphic designer focusing on posture correction and functional strength after long sitting hours.',
          targetWeight: 58,
          currentWeight: 61,
          membershipTier: 'Pro Coaching',
          joinedDate: '2026-10-15',
        },
      });

      // Elena progress logs
      await ProgressModel.insertMany([
        {
          name: 'Elena Week 1 Weight Log',
          userId: clientElena._id.toString(),
          trainerId: trainerMarcus._id.toString(),
          status: 'active',
          metadata: {
            date: '2026-10-15',
            weight: 62.5,
            bodyFatPercentage: 24.2,
            waistCm: 71,
            notes: 'Initial assessment completed. Commencing metabolic conditioning.',
          },
        },
        {
          name: 'Elena Week 4 Weight Log',
          userId: clientElena._id.toString(),
          trainerId: trainerMarcus._id.toString(),
          status: 'active',
          metadata: {
            date: '2026-11-12',
            weight: 61.0,
            bodyFatPercentage: 23.0,
            waistCm: 69.5,
            notes: 'Consistent with 3x weekly routines. Core engagement noticeably improved.',
          },
        },
      ]);
    }

    let clientDavid = await UsersModel.findOne({ email: 'david.miller@fitnesstracker.local' });
    if (!clientDavid && trainerMarcus) {
      const clientPassword = await hashPassword('Client@David2026!');
      clientDavid = await UsersModel.create({
        fullName: 'David Miller',
        name: 'David Miller',
        email: 'david.miller@fitnesstracker.local',
        password: clientPassword,
        role: 'user',
        gender: 'male',
        dateOfBirth: new Date('1991-09-10'),
        height: 182,
        weight: 88,
        fitnessLevel: 'beginner',
        fitnessGoals: ['Strength Training', 'Weight Loss'],
        trainerId: trainerMarcus._id as any,
        termsConsent: true,
        privacyConsent: true,
        isEmailVerified: true,
        status: 'active',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        metadata: {
          bio: 'Corporate accountant restarting strength training after 4 years sedentary.',
          targetWeight: 82,
          currentWeight: 88,
          membershipTier: 'Pro Coaching',
          joinedDate: '2026-11-01',
        },
      });
    }

    // Seed TrainersModel profile record for Marcus
    if (trainerMarcus) {
      const marcusIdStr = trainerMarcus._id.toString();
      const existingTrainerRecord = await TrainersModel.findOne({ userId: marcusIdStr } as any);
      if (!existingTrainerRecord) {
        await TrainersModel.create({
          name: trainerMarcus.fullName,
          title: trainerMarcus.title,
          description: trainerMarcus.description,
          userId: marcusIdStr as any,
          trainerId: marcusIdStr as any,
          status: 'active',
          metadata: {
            certifications: ['CSCS - National Strength & Conditioning Assoc.', 'USA Weightlifting Level 2', 'Precision Nutrition L1'],
            experienceYears: 9,
            hourlyRate: 65,
            specialties: ['Hypertrophy', 'Biomechanics', 'Strength Periodization', 'Olympic Lifting'],
            availability: {
              days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
              startTime: '08:00 AM',
              endTime: '06:00 PM',
              sessionDurationMin: 60,
            },
            verifiedStatus: 'approved',
            verifiedAt: '2026-01-10T10:00:00Z',
          },
        });
      }
    }

    // Seed Trainer-Assigned Workout Plans
    if (trainerMarcus && testUser) {
      const marcusIdStr = trainerMarcus._id.toString();
      const trainerWorkoutCount = await WorkoutsModel.countDocuments({ trainerId: marcusIdStr } as any);
      if (trainerWorkoutCount === 0) {
        await WorkoutsModel.insertMany([
          {
            name: 'Upper / Lower Strength & Hypertrophy Split',
            title: 'Upper / Lower Strength & Hypertrophy Split',
            description: 'Periodized 4-day split emphasizing progressive overload on heavy compound movements.',
            userId: testUser._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'active',
            metadata: {
              category: 'Strength',
              targetMuscle: 'Full Body',
              durationMinutes: 55,
              difficulty: 'Intermediate',
              weeks: 8,
              frequency: 4,
              clientName: testUser.fullName,
              isTrainerAssigned: true,
              trainerName: trainerMarcus.fullName,
              exercises: [
                { name: 'Barbell Bench Press', sets: 4, reps: 8, weight: 80, restSeconds: 90, instructions: 'Pause 1s at chest.' },
                { name: 'Barbell Back Squat', sets: 4, reps: 6, weight: 110, restSeconds: 120, instructions: 'Break parallel cleanly.' },
                { name: 'Overhead Barbell Press', sets: 3, reps: 8, weight: 50, restSeconds: 90, instructions: 'Lock out overhead.' },
                { name: 'Romanian Deadlift', sets: 4, reps: 8, weight: 95, restSeconds: 90, instructions: 'Feel hamstring stretch.' },
              ],
              schedule: [
                { day: 'Monday', focus: 'Upper Body Power', exercises: ['Barbell Bench Press', 'Pull-Ups', 'Overhead Press'], durationMinutes: 55 },
                { day: 'Tuesday', focus: 'Lower Body Strength', exercises: ['Barbell Squat', 'Romanian Deadlift', 'Walking Lunges'], durationMinutes: 50 },
                { day: 'Thursday', focus: 'Upper Body Hypertrophy', exercises: ['Incline Dumbbell Press', 'Barbell Row', 'Tricep Rope Pushdowns'], durationMinutes: 55 },
                { day: 'Friday', focus: 'Lower Body & Core', exercises: ['Leg Press', 'Hamstring Curls', 'Hanging Leg Raises'], durationMinutes: 50 },
              ],
            },
          },
          ...(clientElena ? [{
            name: 'Functional Mobility & Postural Stability',
            title: 'Functional Mobility & Postural Stability',
            description: 'Correction of anterior pelvic tilt and thoracic stiffness with posterior chain activation.',
            userId: clientElena._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'active',
            metadata: {
              category: 'Mobility & Core',
              targetMuscle: 'Posterior Chain',
              durationMinutes: 40,
              difficulty: 'Intermediate',
              weeks: 6,
              frequency: 3,
              clientName: clientElena.fullName,
              isTrainerAssigned: true,
              trainerName: trainerMarcus.fullName,
              exercises: [
                { name: 'Glute Bridges', sets: 3, reps: 15, weight: 0, restSeconds: 45 },
                { name: 'Bird Dogs', sets: 3, reps: 10, weight: 0, restSeconds: 45 },
                { name: 'Goblet Squats', sets: 3, reps: 12, weight: 16, restSeconds: 60 },
                { name: 'Dead Bug', sets: 3, reps: 12, weight: 0, restSeconds: 45 },
              ],
            },
          }] : []),
        ]);
      }
    }

    // Seed Trainer-Assigned Diet Plans in MealsModel
    if (trainerMarcus && testUser) {
      const marcusIdStr = trainerMarcus._id.toString();
      const trainerMealsCount = await MealsModel.countDocuments({ trainerId: marcusIdStr } as any);
      if (trainerMealsCount === 0) {
        await MealsModel.insertMany([
          {
            name: 'Performance Hypertrophy Nutrition Protocol',
            title: 'Performance Hypertrophy Nutrition Protocol',
            description: 'Balanced macronutrient fuel supporting lean tissue accrual and rapid glycogen replenishment.',
            userId: testUser._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'active',
            metadata: {
              clientName: testUser.fullName,
              isTrainerAssigned: true,
              trainerName: trainerMarcus.fullName,
              targetCalories: 2750,
              proteinGrams: 185,
              carbsGrams: 320,
              fatGrams: 75,
              waterTargetMl: 3200,
              meals: [
                { name: 'Power Oats & Whey', type: 'Breakfast', calories: 650, protein: 45, carbs: 80, fat: 14, foods: ['Rolled Oats (100g)', 'Whey Isolate (30g)', 'Almond Butter (20g)', 'Blueberries (80g)'] },
                { name: 'Grilled Chicken & Quinoa Bowl', type: 'Lunch', calories: 750, protein: 55, carbs: 85, fat: 18, foods: ['Chicken Breast (200g)', 'Quinoa (180g)', 'Steamed Broccoli (150g)', 'Olive Oil (10ml)'] },
                { name: 'Pre-Workout Rice Cakes & Honey', type: 'Snack', calories: 350, protein: 15, carbs: 65, fat: 4, foods: ['Rice Cakes (4 pcs)', 'Raw Honey (20g)', 'BCAA Electrolytes'] },
                { name: 'Lean Sirloin & Sweet Potato', type: 'Dinner', calories: 800, protein: 55, carbs: 80, fat: 24, foods: ['Grass-fed Flank Steak (180g)', 'Baked Sweet Potato (250g)', 'Asparagus (120g)'] },
              ],
              guidelines: [
                'Consume 750ml water immediately upon waking.',
                'Distribute protein evenly across 4 meals (40-50g per feeding).',
                'Pre-workout carb timing: 60 minutes prior to heavy lift session.',
              ],
            },
          },
          ...(clientElena ? [{
            name: 'Metabolic Fat Loss & Hormone Balance',
            title: 'Metabolic Fat Loss & Hormone Balance',
            description: 'Nutrient-dense deficit plan prioritizing high satiety, fiber, and micronutrients.',
            userId: clientElena._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'active',
            metadata: {
              clientName: clientElena.fullName,
              isTrainerAssigned: true,
              trainerName: trainerMarcus.fullName,
              targetCalories: 1750,
              proteinGrams: 135,
              carbsGrams: 160,
              fatGrams: 52,
              waterTargetMl: 2800,
              meals: [
                { name: 'Egg White Veggie Scramble & Avocado', type: 'Breakfast', calories: 420, protein: 34, carbs: 22, fat: 16, foods: ['Whole Eggs (2)', 'Egg Whites (150ml)', 'Spinach & Peppers', 'Avocado (40g)'] },
                { name: 'Salmon Salad with Olive Vinaigrette', type: 'Lunch', calories: 520, protein: 42, carbs: 24, fat: 22, foods: ['Wild Alaskan Salmon (160g)', 'Mixed Greens (200g)', 'Cucumbers', 'Extra Virgin Olive Oil (15ml)'] },
                { name: 'Turkey Breast & Roasted Zucchini', type: 'Dinner', calories: 510, protein: 44, carbs: 45, fat: 12, foods: ['Lean Turkey Breast (180g)', 'Roasted Zucchini & Carrots (200g)', 'Brown Rice (100g)'] },
              ],
            },
          }] : []),
        ]);
      }
    }

    // Seed Trainer Appointments
    if (trainerMarcus) {
      const marcusIdStr = trainerMarcus._id.toString();
      const today = new Date().toISOString().split('T')[0];
      const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      const existingMarcusAppts = await AppointmentsModel.countDocuments({ trainerId: marcusIdStr } as any);
      if (existingMarcusAppts < 3) {
        await AppointmentsModel.insertMany([
          {
            name: 'Today: 1-on-1 Biomechanics & Squat Form Check',
            title: '1-on-1 Biomechanics & Squat Form Check',
            description: 'Live virtual coaching session analyzing depth, bar path, and knee flexion.',
            userId: testUser ? testUser._id.toString() : userId,
            trainerId: trainerMarcus._id.toString(),
            status: 'confirmed',
            metadata: {
              clientName: testUser?.fullName || 'Alex Rivera',
              clientEmail: testUser?.email || 'user@fitnesstracker.local',
              trainerName: trainerMarcus.fullName,
              date: today,
              timeSlot: '02:00 PM - 03:00 PM',
              sessionType: '1-on-1 Video Consultation',
              price: 65,
              meetLink: 'https://meet.fitnesstracker.local/marcus-alex',
              notes: 'Focus on knee valgus on 80%+ 1RM squat loads.',
            },
          },
          ...(clientElena ? [{
            name: 'Tomorrow: Posture & Thoracic Mobility Review',
            title: 'Posture & Thoracic Mobility Review',
            description: 'Evaluation of spinal alignment and pelvic tilt progress.',
            userId: clientElena._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'confirmed',
            metadata: {
              clientName: clientElena.fullName,
              clientEmail: clientElena.email,
              trainerName: trainerMarcus.fullName,
              date: tomorrow,
              timeSlot: '10:00 AM - 11:00 AM',
              sessionType: 'In-Person Studio Coaching',
              price: 75,
              location: 'Metro Elite Studio - Room 2B',
              notes: 'Bring current band resistance equipment.',
            },
          }] : []),
          ...(clientDavid ? [{
            name: 'Completed: Beginner Strength Foundations Onboarding',
            title: 'Beginner Strength Foundations Onboarding',
            description: 'Movement pattern baseline screen and safety protocols.',
            userId: clientDavid._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'completed',
            metadata: {
              clientName: clientDavid.fullName,
              clientEmail: clientDavid.email,
              trainerName: trainerMarcus.fullName,
              date: '2026-11-16',
              timeSlot: '04:00 PM - 05:00 PM',
              sessionType: '1-on-1 Video Consultation',
              price: 65,
              notes: 'David demonstrated good hip hinge mechanics. Ready for barbell introduction.',
            },
          }] : []),
        ]);
      }
    }

    // Seed Messages
    if (trainerMarcus && testUser) {
      const marcusIdStr = trainerMarcus._id.toString();
      const messagesCount = await MessagesModel.countDocuments({ trainerId: marcusIdStr } as any);
      if (messagesCount === 0) {
        await MessagesModel.insertMany([
          {
            name: 'Coach Marcus Vance',
            title: 'Form check follow-up',
            description: 'Hey Alex! Great job on hitting that 110kg squat cleanly this week.',
            userId: testUser._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'active',
            metadata: {
              senderRole: 'trainer',
              senderName: trainerMarcus.fullName,
              text: 'Hey Alex! Great job on hitting that 110kg squat cleanly this week. Keep that brace tight!',
              timestamp: 'Yesterday at 3:15 PM',
              read: true,
            },
          },
          {
            name: 'Alex Rivera',
            title: 'Re: Form check follow-up',
            description: 'Thanks Coach! The cue to push the knees out made a world of difference.',
            userId: testUser._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'active',
            metadata: {
              senderRole: 'user',
              senderName: testUser.fullName,
              text: 'Thanks Coach! The cue to push the knees out made a world of difference. No knee pinching at all.',
              timestamp: 'Yesterday at 4:20 PM',
              read: true,
            },
          },
          {
            name: 'Coach Marcus Vance',
            title: 'Nutrition confirmation',
            description: 'Awesome. Make sure to hit the 185g protein mark especially on heavy training days.',
            userId: testUser._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'active',
            metadata: {
              senderRole: 'trainer',
              senderName: trainerMarcus.fullName,
              text: 'Awesome. Make sure to hit the 185g protein mark especially on heavy training days.',
              timestamp: 'Today at 9:00 AM',
              read: true,
            },
          },
        ]);
      }
    }

    // Seed Reviews
    if (trainerMarcus && testUser) {
      const marcusIdStr = trainerMarcus._id.toString();
      const reviewsCount = await ReviewsModel.countDocuments({ trainerId: marcusIdStr } as any);
      if (reviewsCount === 0) {
        await ReviewsModel.insertMany([
          {
            name: 'Alex Rivera Review',
            title: 'Exceptional Biomechanics Coach',
            description: 'Marcus transformed my compound lifting technique and broke my plateau.',
            userId: testUser._id.toString(),
            trainerId: marcusIdStr,
            status: 'active',
            metadata: {
              clientName: testUser.fullName,
              clientAvatar: testUser.avatar,
              rating: 5,
              comment: 'Coach Marcus transformed my compound lifting technique and helped me add 20kg to my squat with zero knee pain. Highly recommended!',
              date: '2026-11-10',
              sessionVerified: true,
              trainerReply: 'Proud of your consistency and discipline Alex! You put in the hard work every single week.',
              repliedAt: '2026-11-11',
            },
          },
          ...(clientElena ? [{
            name: 'Elena Rostova Review',
            title: 'Posture and Back Pain Relief',
            description: 'Marcus designed a tailored mobility split that completely healed my lower back fatigue.',
            userId: clientElena._id.toString(),
            trainerId: marcusIdStr,
            status: 'active',
            metadata: {
              clientName: clientElena.fullName,
              clientAvatar: clientElena.avatar,
              rating: 5,
              comment: 'Marcus designed a tailored mobility split that completely healed my lower back fatigue from desk work. True professional!',
              date: '2026-11-05',
              sessionVerified: true,
            },
          }] : []),
          ...(clientDavid ? [{
            name: 'David Miller Review',
            title: 'Patient and Inspiring for Beginners',
            description: 'Super encouraging and broke down barbell fundamentals without intimidation.',
            userId: clientDavid._id.toString(),
            trainerId: marcusIdStr,
            status: 'active',
            metadata: {
              clientName: clientDavid.fullName,
              clientAvatar: clientDavid.avatar,
              rating: 5,
              comment: 'Super encouraging and broke down barbell fundamentals without intimidation. Looking forward to our next phase!',
              date: '2026-11-17',
              sessionVerified: true,
            },
          }] : []),
        ]);
      }
    }

    // Seed Payments & Earnings for Marcus
    if (trainerMarcus && testUser) {
      const marcusIdStr = trainerMarcus._id.toString();
      const paymentsCount = await PaymentsModel.countDocuments({ trainerId: marcusIdStr } as any);
      if (paymentsCount === 0) {
        await PaymentsModel.insertMany([
          {
            name: '1-on-1 Consultation Payout - Alex Rivera',
            title: 'Consultation Fee',
            description: '1-on-1 Virtual Coaching Call',
            userId: testUser._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'paid',
            metadata: {
              clientName: testUser.fullName,
              sessionType: '1-on-1 Video Consultation',
              grossAmount: 65,
              platformFee: 6.5,
              netAmount: 58.5,
              date: '2026-11-15',
              invoiceId: 'INV-2026-8801',
              paymentMethod: 'Stripe Direct Deposit',
            },
          },
          ...(clientElena ? [{
            name: 'Monthly Pro Coaching - Elena Rostova',
            title: 'Pro Coaching Package',
            description: 'Custom programming & weekly form reviews',
            userId: clientElena._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'paid',
            metadata: {
              clientName: clientElena.fullName,
              sessionType: 'Monthly Coaching Retainer',
              grossAmount: 220,
              platformFee: 22,
              netAmount: 198,
              date: '2026-11-01',
              invoiceId: 'INV-2026-8742',
              paymentMethod: 'Bank Transfer (ACH)',
            },
          }] : []),
          ...(clientDavid ? [{
            name: 'Foundations Session - David Miller',
            title: 'Onboarding Session',
            description: 'Initial biomechanics screening',
            userId: clientDavid._id.toString(),
            trainerId: trainerMarcus._id.toString(),
            status: 'pending',
            metadata: {
              clientName: clientDavid.fullName,
              sessionType: 'In-Person Consultation',
              grossAmount: 65,
              platformFee: 6.5,
              netAmount: 58.5,
              date: '2026-11-17',
              invoiceId: 'INV-2026-8910',
              paymentMethod: 'Escrow Release Pending',
            },
          }] : []),
        ]);
      }
    }

    logger.info(`[User Seeding] Completed full user & trainer initial data seeding for ${testUser?.email || 'user'}`);
  } catch (error) {
    logger.error('[User Seeding] Failed to seed initial user data:', error);
    throw error;
  }
}
