import { Component, OnInit, inject } from '@angular/core';
import { AlertController, LoadingController, ToastController, ViewWillEnter } from '@ionic/angular';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-analisis',
  templateUrl: './analisis.page.html',
  styleUrls: ['./analisis.page.scss'],
  standalone: false,
})
export class AnalisisPage implements OnInit, ViewWillEnter {
  private apiService = inject(ApiService);
  private alertCtrl = inject(AlertController);
  private loadingCtrl = inject(LoadingController);
  private toastCtrl = inject(ToastController);
  // Data aktual
  nutritionScore: number = 0;
  weeklyCalories = [
    { day: 'Sen', value: 0, progress: 0 },
    { day: 'Sel', value: 0, progress: 0 },
    { day: 'Rab', value: 0, progress: 0 },
    { day: 'Kam', value: 0, progress: 0 },
    { day: 'Jum', value: 0, progress: 0 },
    { day: 'Sab', value: 0, progress: 0 },
    { day: 'Min', value: 0, progress: 0 }
  ];

  macrosAverage = [
    { label: 'Protein', value: 0, color: '#10b981' },
    { label: 'Karbo', value: 0, color: '#3b82f6' },
    { label: 'Lemak', value: 0, color: '#fb7185' }
  ];

  habits = [
    { icon: 'time-outline', label: 'Makan Tepat Waktu', status: 'Optimal', value: '100%', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
    { icon: 'cafe-outline', label: 'Porsi Sarapan', status: 'Teratur', value: 'Sering', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
    { icon: 'moon-outline', label: 'Camilan Malam', status: 'Sehat & Rendah', value: 'Jarang', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' }
  ];

  // Data Berat Badan
  weightLogs: any[] = [];
  currentWeight: number = 0;
  startWeight: number = 0;
  weightChange: string = '0';
  changeType: 'loss' | 'gain' | 'none' = 'none';

  constructor() {}

  ngOnInit() {
    this.refreshData();
  }

  ionViewWillEnter() {
    this.refreshData();
  }

  refreshData() {
    this.calculateWeeklyData();
    this.fetchWeightLogs();
  }

  fetchWeightLogs() {
    this.apiService.getWeightLogs().subscribe({
      next: (res: any[]) => {
        this.weightLogs = res;
        if (res.length > 0) {
          this.currentWeight = Number(res[res.length - 1].berat);
          this.startWeight = Number(res[0].berat);
          
          const diff = this.currentWeight - this.startWeight;
          this.weightChange = Math.abs(diff).toFixed(1);
          
          if (diff < 0) this.changeType = 'loss';
          else if (diff > 0) this.changeType = 'gain';
          else this.changeType = 'none';
        }
      }
    });
  }

  async addWeightEntry() {
    const alert = await this.alertCtrl.create({
      header: 'Input Berat Badan',
      subHeader: 'Masukkan berat badan Anda hari ini (kg)',
      inputs: [
        {
          name: 'berat',
          type: 'number',
          placeholder: 'Contoh: 70.5',
          min: 20,
          max: 300
        }
      ],
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Simpan',
          handler: (data) => {
            if (data.berat) {
              this.saveWeight(data.berat);
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async saveWeight(berat: number) {
    const loading = await this.loadingCtrl.create({ message: 'Menyimpan...' });
    await loading.present();

    const today = new Date().toISOString().split('T')[0];
    
    this.apiService.addWeightLog({
      berat: berat,
      tanggal: today
    }).subscribe({
      next: () => {
        loading.dismiss();
        this.fetchWeightLogs();
        this.showToast('Berat badan berhasil disimpan!');
      },
      error: () => {
        loading.dismiss();
        this.showToast('Gagal menyimpan data.', 'danger');
      }
    });
  }

  async showToast(msg: string, color: string = 'success') {
    const toast = await this.toastCtrl.create({
      message: msg,
      duration: 2000,
      color: color,
      position: 'bottom'
    });
    await toast.present();
  }

  calculateWeeklyData() {
    // 1. Tentukan rentang waktu minggu ini (Senin - Minggu)
    const now = new Date();
    const dayOfWeek = now.getDay() || 7; // 1 (Senin) - 7 (Minggu)
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dayOfWeek - 1));
    monday.setHours(0, 0, 0, 0);

    // 2. Reset array mingguan ke 0
    this.weeklyCalories = [
      { day: 'Sen', value: 0, progress: 0 },
      { day: 'Sel', value: 0, progress: 0 },
      { day: 'Rab', value: 0, progress: 0 },
      { day: 'Kam', value: 0, progress: 0 },
      { day: 'Jum', value: 0, progress: 0 },
      { day: 'Sab', value: 0, progress: 0 },
      { day: 'Min', value: 0, progress: 0 }
    ];

    // 3. Ambil target kalori pengguna
    let targetCalories = 2200;
    const profileStr = localStorage.getItem('user_profile');
    if (profileStr) {
      const profile = JSON.parse(profileStr);
      if (profile.tujuan === 'lose') targetCalories = 1800;
      else if (profile.tujuan === 'gain') targetCalories = 2600;
    }

    // 4. Baca catatan makanan
    this.apiService.getFoodLogs().subscribe({
      next: (res: any[]) => {
        let allLogs = res.map((l: any) => ({
          ...l,
          waktuMakan: l.waktu_makan,
          namaMakanan: l.nama_makanan,
        }));
        localStorage.setItem('eatwise_all_food_logs', JSON.stringify(allLogs));
        this.processWeeklyLogs(allLogs, monday, targetCalories);
      },
      error: (err) => {
        const savedLogsStr = localStorage.getItem('eatwise_all_food_logs');
        if (savedLogsStr) {
          try {
             this.processWeeklyLogs(JSON.parse(savedLogsStr), monday, targetCalories);
          } catch(e) {}
        }
      }
    });
  }

  processWeeklyLogs(allLogs: any[], monday: Date, targetCalories: number) {
    let totalWeeklyCarbs = 0;
    let totalWeeklyProtein = 0;
    let totalWeeklyFats = 0;

    if (Array.isArray(allLogs)) {
      allLogs.forEach((log: any) => {
        const logDate = new Date(log.tanggal);
        logDate.setHours(0,0,0,0);
        
        const diffTime = logDate.getTime() - monday.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        // Memastikan catatan makanan berada dalam minggu ini
        if (diffDays >= 0 && diffDays < 7) {
           let cals = 0;
           switch (log.kategori) {
             case 'Karbohidrat': cals = 200; totalWeeklyCarbs += 40; break;
             case 'Protein': cals = 150; totalWeeklyProtein += 30; break;
             case 'Lemak': cals = 135; totalWeeklyFats += 15; break;
             case 'Sayur':
             case 'Buah': cals = 60; totalWeeklyCarbs += 15; break;
             default: cals = 105; totalWeeklyCarbs+=10; totalWeeklyProtein+=5; totalWeeklyFats+=5; break;
           }
           
           const logDayNum = logDate.getDay() || 7;
           const index = logDayNum - 1; // 0 untuk Senin
           this.weeklyCalories[index].value += cals;
        }
      });
    }

    // 5. Hitung rata-rata makronutrisi dan progres harian
    let daysWithCals = 0;
    let totalWeeklyCals = 0;
    this.weeklyCalories.forEach(day => {
      day.progress = Math.min(100, Math.round((day.value / targetCalories) * 100));
      if (day.value > 0) {
         totalWeeklyCals += day.value;
         daysWithCals++;
      }
    });

    if (daysWithCals > 0) {
      this.nutritionScore = Math.round((totalWeeklyCals / (targetCalories * daysWithCals)) * 100);
      if (this.nutritionScore > 100) this.nutritionScore = 100;
    } else {
      this.nutritionScore = 0; // Jika belum ada makan di minggu ini, skornya 0
    }

    // Rata-rata persentase Makro mingguan
    const totalMacro = totalWeeklyCarbs + totalWeeklyProtein + totalWeeklyFats;
    if (totalMacro > 0) {
      this.macrosAverage[0].value = Math.round((totalWeeklyProtein / totalMacro) * 100);
      this.macrosAverage[1].value = Math.round((totalWeeklyCarbs / totalMacro) * 100);
      this.macrosAverage[2].value = Math.round((totalWeeklyFats / totalMacro) * 100);
    } else {
      this.macrosAverage[0].value = 0;
      this.macrosAverage[1].value = 0;
      this.macrosAverage[2].value = 0;
    }
  }
}
