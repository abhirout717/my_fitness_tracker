import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Plus, Trash2, Dumbbell } from 'lucide-react';

interface Workout {
  id: string;
  exercise_name: string;
  duration_minutes: number;
  calories_burned: number;
  workout_date: string;
  notes: string;
}

interface WorkoutTrackerProps {
  compact?: boolean;
  onAdd?: () => void;
}

export const WorkoutTracker = ({ compact = false, onAdd }: WorkoutTrackerProps) => {
  const { user } = useAuth();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [exerciseName, setExerciseName] = useState('');
  const [duration, setDuration] = useState('');
  const [calories, setCalories] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!compact) {
      loadWorkouts();
    }
  }, [compact]);

  const loadWorkouts = async () => {
    const { data } = await supabase
      .from('workouts')
      .select('*')
      .eq('user_id', user?.id)
      .order('workout_date', { ascending: false })
      .limit(20);

    setWorkouts(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from('workouts').insert([
        {
          user_id: user?.id,
          exercise_name: exerciseName,
          duration_minutes: parseInt(duration),
          calories_burned: parseInt(calories),
          notes,
          workout_date: new Date().toISOString(),
        },
      ]);

      if (error) throw error;

      setExerciseName('');
      setDuration('');
      setCalories('');
      setNotes('');
      setShowForm(false);

      if (!compact) {
        loadWorkouts();
      }
      if (onAdd) {
        onAdd();
      }
    } catch (error) {
      console.error('Error adding workout:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await supabase.from('workouts').delete().eq('id', id);
      loadWorkouts();
      if (onAdd) {
        onAdd();
      }
    } catch (error) {
      console.error('Error deleting workout:', error);
    }
  };

  return (
    <div>
      {!compact && (
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Workout Tracker</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition"
          >
            <Plus className="w-5 h-5" />
            <span>Add Workout</span>
          </button>
        </div>
      )}

      {(showForm || compact) && (
        <form onSubmit={handleSubmit} className="space-y-4 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Exercise Name
              </label>
              <input
                type="text"
                value={exerciseName}
                onChange={(e) => setExerciseName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="e.g., Running, Cycling"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration (minutes)
              </label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="30"
                required
                min="1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Calories Burned
              </label>
              <input
                type="number"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="200"
                required
                min="0"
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
                placeholder="Felt great!"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg font-medium transition disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add Workout'}
            </button>
            {!compact && (
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-6 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 rounded-lg font-medium transition"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {!compact && workouts.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-gray-700 mb-3">Recent Workouts</h3>
          {workouts.map((workout) => (
            <div
              key={workout.id}
              className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-blue-300 transition"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <div className="bg-blue-100 p-2 rounded-lg">
                    <Dumbbell className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-800">{workout.exercise_name}</h4>
                    <div className="flex flex-wrap gap-3 mt-1 text-sm text-gray-600">
                      <span>{workout.duration_minutes} min</span>
                      <span>{workout.calories_burned} cal</span>
                      <span className="text-gray-400">
                        {new Date(workout.workout_date).toLocaleDateString()}
                      </span>
                    </div>
                    {workout.notes && (
                      <p className="text-sm text-gray-600 mt-1">{workout.notes}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(workout.id)}
                  className="text-red-500 hover:text-red-700 transition p-1"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!compact && workouts.length === 0 && !showForm && (
        <div className="text-center py-12 text-gray-500">
          <Dumbbell className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No workouts logged yet. Add your first workout!</p>
        </div>
      )}
    </div>
  );
};
