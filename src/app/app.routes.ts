import { Routes } from '@angular/router';

export const routes: Routes = [
    {
        path: '',
        loadComponent: () => import('./rating-form/rating-form.component').then(m => m.RatingFormComponent),
    },
];
