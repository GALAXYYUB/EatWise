import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  constructor() {
    this.initStorage();
  }

  // Inisialisasi storage jika kosong
  private initStorage() {
    if (!localStorage.getItem('food_logs')) localStorage.setItem('food_logs', JSON.stringify([]));
    if (!localStorage.getItem('weight_logs')) localStorage.setItem('weight_logs', JSON.stringify([]));
    if (!localStorage.getItem('meal_plans')) localStorage.setItem('meal_plans', JSON.stringify([]));
    if (!localStorage.getItem('exercise_logs')) localStorage.setItem('exercise_logs', JSON.stringify([]));
  }

  // Helper untuk generate ID
  private generateId(): number {
    return new Date().getTime();
  }

  // --- Food Logs ---
  
  getFoodLogs(): Observable<any> {
    const logs = JSON.parse(localStorage.getItem('food_logs') || '[]');
    return of(logs).pipe(delay(300)); // Simulasi network delay
  }

  addFoodLog(data: any): Observable<any> {
    const logs = JSON.parse(localStorage.getItem('food_logs') || '[]');
    const newLog = { ...data, id: this.generateId(), created_at: new Date().toISOString() };
    logs.push(newLog);
    localStorage.setItem('food_logs', JSON.stringify(logs));
    return of({ status: 'success', data: newLog }).pipe(delay(300));
  }

  updateFoodLog(id: string | number, data: any): Observable<any> {
    const logs = JSON.parse(localStorage.getItem('food_logs') || '[]');
    const index = logs.findIndex((log: any) => log.id == id);
    if (index !== -1) {
      logs[index] = { ...logs[index], ...data };
      localStorage.setItem('food_logs', JSON.stringify(logs));
      return of({ status: 'success', data: logs[index] }).pipe(delay(300));
    }
    return of({ status: 'error', message: 'Not found' }).pipe(delay(300));
  }

  deleteFoodLog(id: string | number): Observable<any> {
    let logs = JSON.parse(localStorage.getItem('food_logs') || '[]');
    logs = logs.filter((log: any) => log.id != id);
    localStorage.setItem('food_logs', JSON.stringify(logs));
    return of({ status: 'success' }).pipe(delay(300));
  }

  resetFoodLogs(): Observable<any> {
    localStorage.setItem('food_logs', JSON.stringify([]));
    return of({ status: 'success' }).pipe(delay(300));
  }

  // --- Weight Logs ---
  
  getWeightLogs(): Observable<any> {
    const logs = JSON.parse(localStorage.getItem('weight_logs') || '[]');
    return of(logs).pipe(delay(300));
  }

  addWeightLog(data: any): Observable<any> {
    const logs = JSON.parse(localStorage.getItem('weight_logs') || '[]');
    const newLog = { ...data, id: this.generateId(), created_at: new Date().toISOString() };
    logs.push(newLog);
    localStorage.setItem('weight_logs', JSON.stringify(logs));
    return of({ status: 'success', data: newLog }).pipe(delay(300));
  }

  deleteWeightLog(id: string | number): Observable<any> {
    let logs = JSON.parse(localStorage.getItem('weight_logs') || '[]');
    logs = logs.filter((log: any) => log.id != id);
    localStorage.setItem('weight_logs', JSON.stringify(logs));
    return of({ status: 'success' }).pipe(delay(300));
  }

  // --- Meal Plans ---
  
  getMealPlans(tanggal: string): Observable<any> {
    const plans = JSON.parse(localStorage.getItem('meal_plans') || '[]');
    const plansForDate = plans.filter((p: any) => p.tanggal === tanggal);
    return of(plansForDate).pipe(delay(300));
  }

  updateMealPlan(data: any): Observable<any> {
    let plans = JSON.parse(localStorage.getItem('meal_plans') || '[]');
    // Cari apakah sudah ada plan untuk tanggal dan waktu makan tersebut
    const index = plans.findIndex((p: any) => p.tanggal === data.tanggal && p.waktu_makan === data.waktu_makan);
    
    if (index !== -1) {
      plans[index] = { ...plans[index], ...data };
    } else {
      plans.push({ ...data, id: this.generateId() });
    }
    
    localStorage.setItem('meal_plans', JSON.stringify(plans));
    return of({ status: 'success' }).pipe(delay(300));
  }

  // --- Exercise Logs ---
  
  getExerciseLogs(): Observable<any> {
    const logs = JSON.parse(localStorage.getItem('exercise_logs') || '[]');
    return of(logs).pipe(delay(300));
  }

  addExerciseLog(data: any): Observable<any> {
    const logs = JSON.parse(localStorage.getItem('exercise_logs') || '[]');
    const newLog = { ...data, id: this.generateId(), created_at: new Date().toISOString() };
    logs.push(newLog);
    localStorage.setItem('exercise_logs', JSON.stringify(logs));
    return of({ status: 'success', data: newLog }).pipe(delay(300));
  }

  deleteExerciseLog(id: string | number): Observable<any> {
    let logs = JSON.parse(localStorage.getItem('exercise_logs') || '[]');
    logs = logs.filter((log: any) => log.id != id);
    localStorage.setItem('exercise_logs', JSON.stringify(logs));
    return of({ status: 'success' }).pipe(delay(300));
  }
}
