import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { TrendingUp, TrendingDown, Calendar } from 'lucide-react';

interface DailyLog {
  log_date: string;
  weight_kg: number;
}

interface WeeklyStats {
  week: string;
  totalCaloriesConsumed: number;
  totalCaloriesBurned: number;
  workoutCount: number;
}

export const ProgressChart = () => {
  const { user } = useAuth();
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats[]>([]);
  const [currentWeight, setCurrentWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProgressData();
  }, []);

  const loadProgressData = async () => {
    const { data: logs } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', user?.id)
      .order('log_date', { ascending: false })
      .limit(30);

    setDailyLogs(logs || []);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: workouts } = await supabase
      .from('workouts')
      .select('*')
      .eq('user_id', user?.id)
      .gte('workout_date', thirtyDaysAgo.toISOString());

    const { data: meals } = await supabase
      .from('meals')
      .select('*')
      .eq('user_id', user?.id)
      .gte('meal_date', thirtyDaysAgo.toISOString());

    const weeklyData: { [key: string]: WeeklyStats } = {};

    workouts?.forEach((workout) => {
      const week = getWeekKey(new Date(workout.workout_date));
      if (!weeklyData[week]) {
        weeklyData[week] = {
          week,
          totalCaloriesConsumed: 0,
          totalCaloriesBurned: 0,
          workoutCount: 0,
        };
      }
      weeklyData[week].totalCaloriesBurned += workout.calories_burned || 0;
      weeklyData[week].workoutCount += 1;
    });

    meals?.forEach((meal) => {
      const week = getWeekKey(new Date(meal.meal_date));
      if (!weeklyData[week]) {
        weeklyData[week] = {
          week,
          totalCaloriesConsumed: 0,
          totalCaloriesBurned: 0,
          workoutCount: 0,
        };
      }
      weeklyData[week].totalCaloriesConsumed += meal.calories || 0;
    });

    setWeeklyStats(Object.values(weeklyData).sort((a, b) => b.week.localeCompare(a.week)));
  };

  const getWeekKey = (date: Date) => {
    const year = date.getFullYear();
    const week = Math.ceil(
      ((date.getTime() - new Date(year, 0, 1).getTime()) / 86400000 + 1) / 7
    );
    return `${year}-W${week}`;
  };

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const today = new Date().toISOString().split('T')[0];

      const { error } = await supabase
        .from('daily_logs')
        .upsert([
          {
            user_id: user?.id,
            log_date: today,
            weight_kg: parseFloat(currentWeight),
            notes,
          },
        ], { onConflict: 'user_id,log_date' });

      if (error) throw error;

      setCurrentWeight('');
      setNotes('');
      loadProgressData();
    } catch (error) {
      console.error('Error logging weight:', error);
    } finally {
      setLoading(false);
    }
  };

  const weightTrend = dailyLogs.length >= 2
    ? dailyLogs[0].weight_kg - dailyLogs[1].weight_kg
    : 0;

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Progress Tracking</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Log Today's Weight</h3>
          <form onSubmit={handleLogWeight} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={currentWeight}
                onChange={(e) => setCurrentWeight(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="70.5"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="Feeling good!"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-lg font-medium transition disabled:opacity-50"
            >
              {loading ? 'Logging...' : 'Log Weight'}
            </button>
          </form>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Weight Progress</h3>
          {dailyLogs.length > 0 ? (
            <div className="space-y-4">
              <div className="bg-white rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Current Weight</span>
                  <span className="text-3xl font-bold text-gray-800">
                    {dailyLogs[0].weight_kg} kg
                  </span>
                </div>
                <div className="mt-2 flex items-center text-sm">
                  {weightTrend !== 0 && (
                    <>
                      {weightTrend < 0 ? (
                        <TrendingDown className="w-4 h-4 text-green-500 mr-1" />
                      ) : (
                        <TrendingUp className="w-4 h-4 text-orange-500 mr-1" />
                      )}
                      <span className={weightTrend < 0 ? 'text-green-600' : 'text-orange-600'}>
                        {Math.abs(weightTrend).toFixed(1)} kg {weightTrend < 0 ? 'lost' : 'gained'}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-lg p-4">
                <h4 className="font-medium text-gray-700 mb-2">Recent Logs</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {dailyLogs.slice(0, 10).map((log) => (
                    <div
                      key={log.log_date}
                      className="flex items-center justify-between text-sm py-2 border-b border-gray-100 last:border-0"
                    >
                      <span className="text-gray-600">
                        {new Date(log.log_date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      <span className="font-semibold text-gray-800">{log.weight_kg} kg</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No weight logs yet. Start tracking today!</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Weekly Activity Summary</h3>
        {weeklyStats.length > 0 ? (
          <div className="space-y-3">
            {weeklyStats.map((stat) => (
              <div
                key={stat.week}
                className="bg-gray-50 rounded-lg p-4 border border-gray-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-gray-700">Week {stat.week}</span>
                  <span className="text-sm text-gray-600">{stat.workoutCount} workouts</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Calories In:</span>
                    <span className="ml-2 font-semibold text-orange-600">
                      {stat.totalCaloriesConsumed}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Calories Out:</span>
                    <span className="ml-2 font-semibold text-green-600">
                      {stat.totalCaloriesBurned}
                    </span>
                  </div>
                </div>
                <div className="mt-2">
                  <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-blue-500 h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(
                          (stat.totalCaloriesBurned / stat.totalCaloriesConsumed) * 100,
                          100
                        )}%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No activity data yet. Start logging workouts and meals!</p>
          </div>
        )}
      </div>
    </div>
  );
};
