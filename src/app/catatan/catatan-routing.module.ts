import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CatatanPage } from './catatan.page';

const routes: Routes = [
  {
    path: '',
    component: CatatanPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CatatanPageRoutingModule {}
