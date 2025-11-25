import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Activity, Apple, Calendar, LogOut, TrendingUp, User } from 'lucide-react';
import { WorkoutTracker } from './WorkoutTracker';
import { MealTracker } from './MealTracker';
import { ProgressChart } from './ProgressChart';
import { ProfileSetup } from './ProfileSetup';

interface DailyStats {
  totalCaloriesConsumed: number;
  totalCaloriesBurned: number;
  workoutCount: number;
  mealCount: number;
  currentWeight: number | null;
}

export const Dashboard = () => {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'workouts' | 'meals' | 'progress'>('overview');
  const [dailyStats, setDailyStats] = useState<DailyStats>({
    totalCaloriesConsumed: 0,
    totalCaloriesBurned: 0,
    workoutCount: 0,
    mealCount: 0,
    currentWeight: null,
  });
  const [profile, setProfile] = useState<any>(null);
  const [showProfileSetup, setShowProfileSetup] = useState(false);

  useEffect(() => {
    if (user) {
      loadProfile();
      loadDailyStats();
    }
  }, [user]);

  const loadProfile = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user?.id)
      .maybeSingle();

    setProfile(data);
  };

  const loadDailyStats = async () => {
    const today = new Date().toISOString().split('T')[0];

    const { data: workouts } = await supabase
      .from('workouts')
      .select('*')
      .eq('user_id', user?.id)
      .gte('workout_date', today)
      .lt('workout_date', `${today}T23:59:59`);

    const { data: meals } = await supabase
      .from('meals')
      .select('*')
      .eq('user_id', user?.id)
      .gte('meal_date', today)
      .lt('meal_date', `${today}T23:59:59`);

    const { data: dailyLog } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', user?.id)
      .eq('log_date', today)
      .maybeSingle();

    const totalCaloriesBurned = workouts?.reduce((sum, w) => sum + (w.calories_burned || 0), 0) || 0;
    const totalCaloriesConsumed = meals?.reduce((sum, m) => sum + (m.calories || 0), 0) || 0;

    setDailyStats({
      totalCaloriesConsumed,
      totalCaloriesBurned,
      workoutCount: workouts?.length || 0,
      mealCount: meals?.length || 0,
      currentWeight: dailyLog?.weight_kg || null,
    });
  };

  const netCalories = dailyStats.totalCaloriesConsumed - dailyStats.totalCaloriesBurned;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Activity className="w-8 h-8 text-blue-500" />
              <span className="text-xl font-bold text-gray-800">Fitness Tracker</span>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowProfileSetup(true)}
                className="flex items-center space-x-2 text-gray-700 hover:text-blue-500 transition"
              >
                <User className="w-5 h-5" />
                <span className="hidden sm:inline">{profile?.full_name || 'Profile'}</span>
              </button>
              <button
                onClick={signOut}
                className="flex items-center space-x-2 text-gray-700 hover:text-red-500 transition"
              >
                <LogOut className="w-5 h-5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {showProfileSetup && (
        <ProfileSetup
          profile={profile}
          onClose={() => setShowProfileSetup(false)}
          onSave={() => {
            loadProfile();
            setShowProfileSetup(false);
          }}
        />
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-6 py-2 rounded-lg font-medium transition ${
              activeTab === 'overview'
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Calendar className="w-4 h-4 inline mr-2" />
            Overview
          </button>
          <button
            onClick={() => setActiveTab('workouts')}
            className={`px-6 py-2 rounded-lg font-medium transition ${
              activeTab === 'workouts'
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Activity className="w-4 h-4 inline mr-2" />
            Workouts
          </button>
          <button
            onClick={() => setActiveTab('meals')}
            className={`px-6 py-2 rounded-lg font-medium transition ${
              activeTab === 'meals'
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Apple className="w-4 h-4 inline mr-2" />
            Meals
          </button>
          <button
            onClick={() => setActiveTab('progress')}
            className={`px-6 py-2 rounded-lg font-medium transition ${
              activeTab === 'progress'
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <TrendingUp className="w-4 h-4 inline mr-2" />
            Progress
          </button>
        </div>

        {activeTab === 'overview' && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600 text-sm font-medium">Calories Consumed</span>
                  <Apple className="w-5 h-5 text-orange-500" />
                </div>
                <p className="text-3xl font-bold text-gray-800">{dailyStats.totalCaloriesConsumed}</p>
                <p className="text-xs text-gray-500 mt-1">{dailyStats.mealCount} meals today</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600 text-sm font-medium">Calories Burned</span>
                  <Activity className="w-5 h-5 text-green-500" />
                </div>
                <p className="text-3xl font-bold text-gray-800">{dailyStats.totalCaloriesBurned}</p>
                <p className="text-xs text-gray-500 mt-1">{dailyStats.workoutCount} workouts today</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600 text-sm font-medium">Net Calories</span>
                  <TrendingUp className={`w-5 h-5 ${netCalories > 0 ? 'text-orange-500' : 'text-green-500'}`} />
                </div>
                <p className="text-3xl font-bold text-gray-800">{netCalories}</p>
                <p className="text-xs text-gray-500 mt-1">{netCalories > 0 ? 'Surplus' : 'Deficit'}</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600 text-sm font-medium">Current Weight</span>
                  <Calendar className="w-5 h-5 text-blue-500" />
                </div>
                <p className="text-3xl font-bold text-gray-800">
                  {dailyStats.currentWeight ? `${dailyStats.currentWeight} kg` : '-'}
                </p>
                {profile?.target_weight_kg && (
                  <p className="text-xs text-gray-500 mt-1">Target: {profile.target_weight_kg} kg</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Quick Add Workout</h2>
                <WorkoutTracker compact onAdd={loadDailyStats} />
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Quick Add Meal</h2>
                <MealTracker compact onAdd={loadDailyStats} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'workouts' && (
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <WorkoutTracker onAdd={loadDailyStats} />
          </div>
        )}

        {activeTab === 'meals' && (
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <MealTracker onAdd={loadDailyStats} />
          </div>
        )}

        {activeTab === 'progress' && (
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <ProgressChart />
          </div>
        )}
      </div>
    </div>
  );
};
