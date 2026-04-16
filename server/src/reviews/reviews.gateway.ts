import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
} from '@nestjs/websockets';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import { UserRole } from '@prisma/client';

interface CreateReviewPayload {
  dto: CreateReviewDto;
  userId: string;
}

interface UpdateReviewPayload {
  id: string;
  dto: UpdateReviewDto;
  userId: string;
  userRole: UserRole;
}

interface RemoveReviewPayload {
  id: string;
  userId: string;
  userRole: UserRole;
}

@WebSocketGateway({
  namespace: '/reviews',
})
export class ReviewsGateway {
  constructor(private readonly reviewsService: ReviewsService) {}

  @SubscribeMessage('createReview')
  create(@MessageBody() payload: CreateReviewPayload) {
    return this.reviewsService.create(payload.dto, payload.userId);
  }

  @SubscribeMessage('findAllReviews')
  findAll(@MessageBody() query: ReviewQueryDto) {
    return this.reviewsService.findAll(query);
  }

  @SubscribeMessage('findOneReview')
  findOne(@MessageBody() id: string) {
    return this.reviewsService.findOne(id);
  }

  @SubscribeMessage('updateReview')
  update(@MessageBody() payload: UpdateReviewPayload) {
    return this.reviewsService.update(
      payload.id,
      payload.dto,
      payload.userId,
      payload.userRole,
    );
  }

  @SubscribeMessage('removeReview')
  remove(@MessageBody() payload: RemoveReviewPayload) {
    return this.reviewsService.remove(
      payload.id,
      payload.userId,
      payload.userRole,
    );
  }
}
