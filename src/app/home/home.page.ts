import { Component, OnInit, inject, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, IonModal, ToastController, ViewWillEnter } from '@ionic/angular';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage implements OnInit, ViewWillEnter {
  @ViewChild(IonModal) modal!: IonModal;
  private router = inject(Router);
  private apiService = inject(ApiService);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);

  userName: string = 'Pengguna';
  targetCalories: number = 2200;
  waterTarget: number = 8;

  // Variabel state aktual
  currentCalories: number = 0;
  burnedCalories: number = 0;
  waterIntake: number = 0;
  macros: { [key: string]: { current: number, target: number, unit: string, color: string } } = {
    protein: { current: 0, target: 120, unit: 'g', color: '#10b981' },
    carbs: { current: 0, target: 250, unit: 'g', color: '#3b82f6' },
    fats: { current: 0, target: 70, unit: 'g', color: '#fb7185' }
  };

  private STORAGE_KEY = 'eatwise_daily_data';

  // Fitur Baru: Meal Planner & Resep
  mealPlans = [
    { title: 'Sarapan', name: 'Belum diatur', cals: 0, icon: 'cafe-outline', color: '#f59e0b' },
    { title: 'Makan Siang', name: 'Belum diatur', cals: 0, icon: 'restaurant-outline', color: '#10b981' },
    { title: 'Makan Malam', name: 'Belum diatur', cals: 0, icon: 'moon-outline', color: '#3b82f6' },
    { title: 'Cemilan', name: 'Belum diatur', cals: 0, icon: 'fast-food-outline', color: '#ec4899' }
  ];

  // Gudang Resep (Akan diacak setiap hari)
  recipePool = [
    { name: 'Salmon Teriyaki', cals: 350, time: '20m', tag: 'High Protein', keyword: 'salmon' },
    { name: 'Quinoa Bowl', cals: 280, time: '15m', tag: 'Low Carb', keyword: 'quinoa' },
    { name: 'Smoothie Hijau', cals: 180, time: '5m', tag: 'Detox', keyword: 'smoothie' },
    { name: 'Ayam Panggang', cals: 420, time: '30m', tag: 'High Protein', keyword: 'roasted-chicken' },
    { name: 'Salad Alpukat', cals: 220, time: '10m', tag: 'Healthy Fats', keyword: 'avocado-salad' },
    { name: 'Sup Labu Kuning', cals: 150, time: '25m', tag: 'Low Calorie', keyword: 'pumpkin-soup' },
    { name: 'Tuna Sandwich', cals: 310, time: '12m', tag: 'Quick Meal', keyword: 'tuna-sandwich' },
    { name: 'Pasta Gandum', cals: 380, time: '15m', tag: 'Energy', keyword: 'whole-wheat-pasta' }
  ];

  displayedRecipes: any[] = [];
  allRecipes: any[] = []; // Untuk menampung semua resep
  isRecipesModalOpen: boolean = false;

  // Fitur Kalender Rencana
  selectedDate: string = new Date().toISOString();
  selectedDateDisplay: string = 'Hari Ini';

  // Fitur Baru: Notifikasi Pengingat
  showReminder: boolean = false;
  reminderText: string = '';
  reminderIcon: string = 'notifications-outline';

  constructor() {}

  ngOnInit() {
    this.refreshDailyRecipes();
    this.checkAndLoadDailyData();
    this.loadUserProfile();
    this.recalculateNutrition();
  }



  ionViewWillEnter() {
    this.loadUserProfile();
    this.recalculateNutrition();
    this.fetchMealPlans();
  }

  onDateChange(event: any) {
    const date = event.detail.value;
    this.selectedDate = date;
    
    // Update tampilan judul
    const selected = new Date(date);
    const today = new Date();
    
    if (selected.toDateString() === today.toDateString()) {
      this.selectedDateDisplay = 'Hari Ini';
    } else {
      const options: any = { day: 'numeric', month: 'short' };
      this.selectedDateDisplay = selected.toLocaleDateString('id-ID', options);
    }
    
    this.fetchMealPlans();
  }

  closeCalendarModal() {
    this.modal.dismiss();
  }

  fetchMealPlans() {
    const dateOnly = this.selectedDate.split('T')[0];
    // Reset dulu ke default sebelum load data baru
    this.mealPlans.forEach(p => { p.name = 'Belum diatur'; p.cals = 0; });

    this.apiService.getMealPlans(dateOnly).subscribe({
      next: (res: any[]) => {
        if (res && res.length > 0) {
          res.forEach(item => {
            const index = this.mealPlans.findIndex(p => p.title === item.waktu_makan);
            if (index !== -1) {
              this.mealPlans[index].name = item.nama_makanan;
              this.mealPlans[index].cals = item.kalori;
            }
          });
        }
      }
    });
  }

  async editMealPlan(plan: any) {
    const alert = await this.alertCtrl.create({
      header: `Atur Rencana ${plan.title}`,
      inputs: [
        {
          name: 'name',
          type: 'text',
          placeholder: 'Nama Makanan (misal: Nasi Goreng)',
          value: plan.name !== 'Belum diatur' ? plan.name : ''
        },
        {
          name: 'cals',
          type: 'number',
          placeholder: 'Estimasi Kalori (kcal)',
          value: plan.cals > 0 ? plan.cals : ''
        }
      ],
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Simpan',
          handler: (data) => {
            if (data.name && data.cals) {
              this.saveMealPlan(plan.title, data.name, data.cals);
            }
          }
        }
      ]
    });
    await alert.present();
  }

  saveMealPlan(waktu: string, nama: string, kalori: number) {
    const dateOnly = this.selectedDate.split('T')[0];
    this.apiService.updateMealPlan({
      waktu_makan: waktu,
      nama_makanan: nama,
      kalori: kalori,
      tanggal: dateOnly
    }).subscribe({
      next: () => {
        this.fetchMealPlans();
        this.showToast('Rencana makan diperbarui!');
      }
    });
  }

  async showToast(msg: string) {
    const toast = await this.toastCtrl.create({
      message: msg,
      duration: 2000,
      color: 'success',
      position: 'bottom'
    });
    await toast.present();
  }

  refreshDailyRecipes() {
    const today = new Date();
    // Gunakan tanggal sebagai seed (biar semua user dapet resep sama di hari yg sama)
    const seed = today.getFullYear() + today.getMonth() + today.getDate();
    
    const seededRandom = (s: number) => {
      const x = Math.sin(s) * 10000;
      return x - Math.floor(x);
    };

    let selected: any[] = [];
    let poolCopy = [...this.recipePool];
    
    for (let i = 0; i < 3; i++) {
      const index = Math.floor(seededRandom(seed + i) * poolCopy.length);
      const recipe = poolCopy.splice(index, 1)[0];
      selected.push({
        ...recipe,
        img: `https://images.unsplash.com/photo-${this.getRecipeImageId(recipe.keyword)}?auto=format&fit=crop&w=300&q=80`
      });
    }
    this.displayedRecipes = selected;

    // Load semua resep untuk modal
    this.allRecipes = this.recipePool.map(recipe => ({
      ...recipe,
      img: `https://images.unsplash.com/photo-${this.getRecipeImageId(recipe.keyword)}?auto=format&fit=crop&w=300&q=80`
    }));
  }

  openRecipesModal() {
    this.isRecipesModalOpen = true;
  }

  closeRecipesModal() {
    this.isRecipesModalOpen = false;
  }

  getRecipeImageId(keyword: string) {
    // ID Unsplash yang sudah terverifikasi (HD & Food Specific)
    const ids: any = {
      'salmon': '1599084993091-1cb5c0721cc6',
      'quinoa': '1512621776951-a57141f2eefd',
      'smoothie': '1502741224143-90386d7f8c82',
      'roasted-chicken': '1598103442097-8b74394b98c6',
      'avocado-salad': '1512621776951-a57141f2eefd',
      'pumpkin-soup': '1547592166-23ac45744acd',
      'tuna-sandwich': '1528735602780-2552fd46c7af',
      'whole-wheat-pasta': '1473093226795-af9932fe5856'
    };
    return ids[keyword] || '1490645935967-10de6ba17edc';
  }

  recalculateNutrition() {
    const today = new Date().toDateString();
    
    // 1. Tentukan target kalori via Profile (Dinamis: Mifflin-St Jeor)
    const profileStr = localStorage.getItem('user_profile');
    if (profileStr) {
      const profile = JSON.parse(profileStr);
      const bb = parseFloat(profile.beratBadan) || 60;
      const tb = parseFloat(profile.tinggiBadan) || 160;
      const umur = parseInt(profile.umur) || 25;
      const gender = profile.jenisKelamin; // 'Pria' atau 'Wanita'

      // Hitung BMR
      let bmr = 0;
      if (gender === 'Pria') {
        bmr = (10 * bb) + (6.25 * tb) - (5 * umur) + 5;
      } else {
        bmr = (10 * bb) + (6.25 * tb) - (5 * umur) - 161;
      }

      // Total Daily Energy Expenditure (TDEE) - Sedentary default 1.2
      let tdee = bmr * 1.2;

      // Penyesuaian berdasarkan tujuan
      if (profile.tujuan === 'lose') {
        this.targetCalories = Math.round(tdee - 500);
      } else if (profile.tujuan === 'gain') {
        this.targetCalories = Math.round(tdee + 500);
      } else {
        this.targetCalories = Math.round(tdee);
      }

      // Pastikan tidak terlalu rendah (min 1200 kkal untuk keamanan)
      if (this.targetCalories < 1200) this.targetCalories = 1200;
      
    } else {
      this.targetCalories = 2200;
    }

    // 2. Tentukan target makro harian ideal
    this.macros['protein'].target = Math.round((this.targetCalories * 0.3) / 4);
    this.macros['carbs'].target = Math.round((this.targetCalories * 0.45) / 4);
    this.macros['fats'].target = Math.round((this.targetCalories * 0.25) / 9);

    // 3. Ambil data catatan terbaru lalu kalkulasi
    this.apiService.getFoodLogs().subscribe({
      next: (res: any[]) => {
        let allLogs = res.map((l: any) => ({
          ...l,
          waktuMakan: l.waktu_makan,
          namaMakanan: l.nama_makanan,
        }));
        
        // Update Local Storage Cache
        localStorage.setItem('eatwise_all_food_logs', JSON.stringify(allLogs));
        this.processNutritionData(allLogs, today);
      },
      error: (err) => {
        // Fallback local cache
        const savedLogsStr = localStorage.getItem('eatwise_all_food_logs');
        if (savedLogsStr) {
          try {
             this.processNutritionData(JSON.parse(savedLogsStr), today);
          } catch(e) {}
        }
      }
    });

    this.apiService.getExerciseLogs().subscribe({
      next: (logs: any[]) => {
        let burned = 0;
        if (Array.isArray(logs)) {
          logs.forEach(log => {
            if (new Date(log.tanggal).toDateString() === today) {
              burned += parseInt(log.kalori) || 0;
            }
          });
        }
        this.burnedCalories = burned;
      }
    });
  }

  processNutritionData(allLogs: any[], today: string) {
    let totalCalories = 0;
    let totalCarbs = 0;
    let totalProtein = 0;
    let totalFats = 0;

    if (Array.isArray(allLogs)) {
      allLogs.forEach((log: any) => {
        // Hanya hitung log makanan untuk hari ini
        if (new Date(log.tanggal).toDateString() === today) {
          switch (log.kategori) {
            case 'Karbohidrat':
              totalCarbs += 40; totalCalories += 200; break;
            case 'Protein':
              totalProtein += 30; totalCalories += 150; break;
            case 'Lemak':
              totalFats += 15; totalCalories += 135; break;
            case 'Sayur':
            case 'Buah':
              totalCarbs += 15; totalCalories += 60; break;
            default:
              totalCarbs += 10; totalProtein += 5; totalFats += 5; totalCalories += 105; break;
          }
        }
      });
    }

    // 4. Perbarui indikator tampilan
    this.macros['protein'].current = totalProtein;
    this.macros['carbs'].current = totalCarbs;
    this.macros['fats'].current = totalFats;
    
    // 5. Simpan total kalori yang sudah dikonsumsi
    this.currentCalories = totalCalories;

    // 6. Cek pengingat
    this.checkReminders();
  }

  checkReminders() {
    const hour = new Date().getHours();
    if (this.waterIntake < 4) {
      this.showReminder = true;
      this.reminderText = `Ayo minum! Baru ${this.waterIntake} gelas hari ini.`;
      this.reminderIcon = 'water-outline';
    } else if (this.currentCalories < 500 && hour > 13) {
      this.showReminder = true;
      this.reminderText = 'Sudah lewat jam makan siang, yuk catat makananmu!';
      this.reminderIcon = 'restaurant-outline';
    } else {
      this.showReminder = false;
    }
  }

  loadUserProfile() {
    const saved = localStorage.getItem('user_profile');
    if (saved) {
      const profile = JSON.parse(saved);
      if (profile.namaLengkap) {
        this.userName = profile.namaLengkap;
      }
    }
  }

  checkAndLoadDailyData() {
    const today = new Date().toDateString();
    const savedDataStr = localStorage.getItem(this.STORAGE_KEY);
    
    if (savedDataStr) {
      const savedData = JSON.parse(savedDataStr);
      if (savedData.date === today) {
        // Jika tanggal masih sama dengan yang tersimpan, load state
        this.currentCalories = savedData.currentCalories;
        this.waterIntake = savedData.waterIntake;
        this.macros = savedData.macros;
        return;
      }
    }
    
    // Jika tidak ada data atau merupakan hari baru, lakukan Reset Harian
    this.resetDailyData(today);
  }

  resetDailyData(dateString: string) {
    this.currentCalories = 0; // Mulai dari 0 di awal hari
    this.waterIntake = 0; // Mulai dari 0 gelas
    this.macros = {
      protein: { current: 0, target: 120, unit: 'g', color: '#10b981' },
      carbs: { current: 0, target: 250, unit: 'g', color: '#3b82f6' },
      fats: { current: 0, target: 70, unit: 'g', color: '#fb7185' }
    };
    this.saveData(dateString);
  }

  saveData(dateString?: string) {
    const dateToSave = dateString || new Date().toDateString();
    const dataToSave = {
      date: dateToSave,
      currentCalories: this.currentCalories,
      waterIntake: this.waterIntake,
      macros: this.macros
    };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(dataToSave));
  }

  get calorieProgress(): number {
    const netCalories = Math.max(0, this.currentCalories - this.burnedCalories);
    return Math.min((netCalories / this.targetCalories) * 100, 100);
  }

  addWater() {
    if (this.waterIntake < this.waterTarget) {
      this.waterIntake++;
      this.saveData();
    }
  }

  removeWater() {
    if (this.waterIntake > 0) {
      this.waterIntake--;
      this.saveData();
    }
  }

  get waterArray() {
    return Array(this.waterTarget).fill(0).map((_, i) => i < this.waterIntake);
  }

  goToCatatan(waktuMakan?: string) {
    if (waktuMakan) {
      this.router.navigate(['/tabs/catatan'], { queryParams: { waktu: waktuMakan } });
    } else {
      this.router.navigate(['/tabs/catatan']);
    }
  }
}

