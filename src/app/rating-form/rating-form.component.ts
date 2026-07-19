import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { StarRatingComponent } from '../star-rating/star-rating.component';

@Component({
  selector: 'app-rating-form',
  imports: [CommonModule, ReactiveFormsModule, StarRatingComponent],
  templateUrl: './rating-form.component.html',
  styleUrl: './rating-form.component.scss'
})
export class RatingFormComponent {

  private fb = inject(FormBuilder);
  ratingForm = this.fb.group({
    rating: [0, [Validators.required, Validators.min(0.5), Validators.max(5)]],
    review: ['', [Validators.required, Validators.minLength(10)]],
  });


  onSubmit(): void {
    if (this.ratingForm.valid) {
      console.log("Submitted : ", this.ratingForm.value);
      // call some api
      this.ratingForm.reset();
    }
  }

}
