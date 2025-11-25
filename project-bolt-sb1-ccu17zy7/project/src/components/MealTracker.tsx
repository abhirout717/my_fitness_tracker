import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Plus, Trash2, Coffee, Sun, Moon, Cookie } from 'lucide-react';

interface Meal {
  id: string;
  meal_type: string;
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  meal_date: string;
  notes: string;
}

interface MealTrackerProps {
  compact?: boolean;
  onAdd?: () => void;
}

const mealIcons = {
  breakfast: Sun,
  lunch: Coffee,
  dinner: Moon,
  snack: Cookie,
};

export const MealTracker = ({ compact = false, onAdd }: MealTrackerProps) => {
  const { user } = useAuth();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [mealType, setMealType] = useState('breakfast');
  const [foodName, setFoodName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!compact) {
      loadMeals();
    }
  }, [compact]);

  const loadMeals = async () => {
    const { data } = await supabase
      .from('meals')
      .select('*')
      .eq('user_id', user?.id)
      .order('meal_date', { ascending: false })
      .limit(20);

    setMeals(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from('meals').insert([
        {
          user_id: user?.id,
          meal_type: mealType,
          food_name: foodName,
          calories: parseInt(calories),
          protein_g: parseFloat(protein) || 0,
          carbs_g: parseFloat(carbs) || 0,
          fats_g: parseFloat(fats) || 0,
          notes,
          meal_date: new Date().toISOString(),
        },
      ]);

      if (error) throw error;

      setFoodName('');
      setCalories('');
      setProtein('');
      setCarbs('');
      setFats('');
      setNotes('');
      setShowForm(false);

      if (!compact) {
        loadMeals();
      }
      if (onAdd) {
        onAdd();
      }
    } catch (error) {
      console.error('Error adding meal:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await supabase.from('meals').delete().eq('id', id);
      loadMeals();
      if (onAdd) {
        onAdd();
      }
    } catch (error) {
      console.error('Error deleting meal:', error);
    }
  };

  const getMealIcon = (type: string) => {
    const Icon = mealIcons[type as keyof typeof mealIcons] || Coffee;
    return Icon;
  };

  return (
    <div>
      {!compact && (
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Meal Tracker</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition"
          >
            <Plus className="w-5 h-5" />
            <span>Add Meal</span>
          </button>
        </div>
      )}

      {(showForm || compact) && (
        <form onSubmit={handleSubmit} className="space-y-4 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Meal Type
              </label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Food Name
              </label>
              <input
                type="text"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="e.g., Chicken Salad"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Calories
              </label>
              <input
                type="number"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="350"
                required
                min="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Protein (g)
              </label>
              <input
                type="number"
                step="0.1"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="25"
                min="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Carbs (g)
              </label>
              <input
                type="number"
                step="0.1"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="30"
                min="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fats (g)
              </label>
              <input
                type="number"
                step="0.1"
                value={fats}
                onChange={(e) => setFats(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="10"
                min="0"
              />
            </div>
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
              placeholder="Homemade, delicious!"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg font-medium transition disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add Meal'}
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

      {!compact && meals.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-gray-700 mb-3">Recent Meals</h3>
          {meals.map((meal) => {
            const Icon = getMealIcon(meal.meal_type);
            return (
              <div
                key={meal.id}
                className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-orange-300 transition"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    <div className="bg-orange-100 p-2 rounded-lg">
                      <Icon className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-gray-800">{meal.food_name}</h4>
                        <span className="text-xs bg-gray-200 px-2 py-1 rounded-full text-gray-600 capitalize">
                          {meal.meal_type}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-3 mt-1 text-sm text-gray-600">
                        <span className="font-medium">{meal.calories} cal</span>
                        {meal.protein_g > 0 && <span>P: {meal.protein_g}g</span>}
                        {meal.carbs_g > 0 && <span>C: {meal.carbs_g}g</span>}
                        {meal.fats_g > 0 && <span>F: {meal.fats_g}g</span>}
                        <span className="text-gray-400">
                          {new Date(meal.meal_date).toLocaleDateString()}
                        </span>
                      </div>
                      {meal.notes && (
                        <p className="text-sm text-gray-600 mt-1">{meal.notes}</p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(meal.id)}
                    className="text-red-500 hover:text-red-700 transition p-1"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!compact && meals.length === 0 && !showForm && (
        <div className="text-center py-12 text-gray-500">
          <Coffee className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No meals logged yet. Add your first meal!</p>
        </div>
      )}
    </div>
  );
};
