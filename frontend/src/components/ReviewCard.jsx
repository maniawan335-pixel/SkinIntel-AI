import React from 'react';
import StarRating from './StarRating';

const ReviewCard = ({ review }) => {
    return (
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center font-bold text-orange-600">
                        {review.owner_name ? review.owner_name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div>
                        <h4 className="font-bold text-gray-900">{review.owner_name}</h4>
                        <p className="text-xs text-gray-500">{review.created_at}</p>
                    </div>
                </div>
                <StarRating rating={review.rating} size={14} />
            </div>
            <p className="text-gray-600 text-sm leading-relaxed italic">
                "{review.review_text}"
            </p>
        </div>
    );
};

export default ReviewCard;
