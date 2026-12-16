'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api, errorMessage } from '@/lib/api';

interface MyRating {
  score: number;
  comment?: string;
}

export function RateForm() {
  const qc = useQueryClient();
  const [score, setScore] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');

  const existing = useQuery({
    queryKey: ['rating', 'me'],
    queryFn: async () => (await api.get<MyRating | null>('/ratings/me')).data,
  });

  useEffect(() => {
    if (existing.data) {
      setScore(existing.data.score);
      setComment(existing.data.comment ?? '');
    }
  }, [existing.data]);

  const save = useMutation({
    mutationFn: () => api.put('/ratings/me', { score, comment: comment || undefined }),
    onSuccess: () => {
      toast.success('Thank you for your feedback!');
      qc.invalidateQueries({ queryKey: ['rating'] });
      qc.invalidateQueries({ queryKey: ['rating-summary'] });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <div className="max-w-xl rounded-box border border-base-300 bg-base-100 p-6">
      <p className="font-display text-base font-bold">How has your PrintCraft experience been?</p>
      <p className="mt-1 text-sm text-base-content/60">
        Your score updates our storefront rating and helps us improve print quality.
      </p>

      <div className="mt-4 flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={score === n}
            aria-label={`${n} star${n === 1 ? '' : 's'}`}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setScore(n)}
            className="rounded p-1 transition hover:scale-105"
          >
            <Star
              size={30}
              className={
                (hover || score) >= n ? 'fill-warning text-warning' : 'text-base-content/20'
              }
            />
          </button>
        ))}
        {score > 0 && (
          <span className="ml-2 font-mono text-xs text-base-content/60">{score} / 5</span>
        )}
      </div>

      <label className="mt-5 block">
        <span className="mb-1.5 block text-[13px] font-medium text-base-content/85">
          Comment (optional)
        </span>
        <textarea
          className="textarea w-full"
          rows={4}
          maxLength={500}
          placeholder="Tell us about fabric quality, print sharpness, or delivery…"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </label>

      <button
        type="button"
        className="btn btn-primary btn-sm mt-5 h-10 px-5"
        disabled={!score || save.isPending}
        onClick={() => save.mutate()}
      >
        {save.isPending && <span className="loading loading-spinner loading-xs" />}
        {existing.data ? 'Update rating' : 'Submit rating'}
      </button>
    </div>
  );
}
