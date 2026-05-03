import React from 'react';
import { Star } from 'lucide-react';

const StarRating = ({ rating, max = 5, size = 16, className = "" }) => {
    return (
        <div className={`flex items-center gap-1 ${className}`}>
            {[...Array(max)].map((_, i) => (
                <Star
                    key={i}
                    size={size}
                    className={i < Math.floor(rating) ? "fill-orange-400 text-orange-400" : "text-gray-300"}
                />
            ))}
            <span className="text-sm font-bold text-gray-700 ml-1">{rating.toFixed(1)}</span>
        </div>
    );
};

export default StarRating;
