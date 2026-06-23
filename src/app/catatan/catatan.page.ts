import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { IonContent, ToastController } from '@ionic/angular';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-catatan',
  templateUrl: './catatan.page.html',
  styleUrls: ['./catatan.page.scss'],
  standalone: false,
})
export class CatatanPage implements OnInit {
  private route = inject(ActivatedRoute);
  private apiService = inject(ApiService);
  @ViewChild(IonContent, { static: false }) content!: IonContent;

  editingId: string | null = null;
  editingExerciseId: string | null = null;
  catatanType: 'makanan' | 'olahraga' = 'makanan';

  foodData: any = {
    tanggal: new Date().toISOString(),
    waktuMakan: 'Pagi',
    namaMakanan: '',
    porsi: '',
    kategori: 'Karbohidrat'
  };

  exerciseData: any = {
    tanggal: new Date().toISOString(),
    durasi: '',
    namaOlahraga: '',
    kalori: ''
  };

  // Riwayat Log Harian & Keseluruhan
  foodLogs: any[] = [];
  allFoodLogs: any[] = [];
  
  todayExerciseLogs: any[] = [];
  allExerciseLogs: any[] = [];

  viewMode: 'today' | 'history' = 'today';
  private STORAGE_KEY_OLD = 'eatwise_food_logs_data';
  private STORAGE_KEY_NEW = 'eatwise_all_food_logs';

  kategoriOptions = ['Karbohidrat', 'Protein', 'Lemak', 'Sayur', 'Buah', 'Lainnya'];
  waktuOptions = ['Pagi', 'Siang', 'Malam', 'Cemilan'];

  constructor(private toastCtrl: ToastController) {}

  ngOnInit() {
    this.checkAndLoadLogs();
    this.checkAndLoadExerciseLogs();

    this.route.queryParams.subscribe(params => {
      if (params['waktu']) {
        this.foodData.waktuMakan = params['waktu'];
      }
    });
  }

  onTabChange() {
    this.cancelEdit();
    this.cancelExerciseEdit();
  }

  checkAndLoadLogs() {
    // 1. Coba ambil dari API if online
    this.apiService.getFoodLogs().subscribe({
      next: (res: any[]) => {
        // Normalisasi data dari DB laravel ke map lokal
        this.allFoodLogs = res.map((l: any) => ({
          ...l,
          waktuMakan: l.waktu_makan,
          namaMakanan: l.nama_makanan,
        }));
        // Update Local Storage Cache
        localStorage.setItem(this.STORAGE_KEY_NEW, JSON.stringify(this.allFoodLogs));
        this.updateTodayLogs();
      },
      error: (err) => {
        console.error('Gagal fetch API, menggunakan cache lokal:', err);
        // 2. Jika gagal, ambil dari lokal
        const savedDataStr = localStorage.getItem(this.STORAGE_KEY_NEW);
        if (savedDataStr) {
          this.allFoodLogs = JSON.parse(savedDataStr);
        }
        
        this.allFoodLogs = this.allFoodLogs.map(l => ({
          ...l, 
          id: l.id || Date.now().toString() + Math.random().toString().slice(2,6)
        }));
        
        this.updateTodayLogs();
      }
    });
  }

  updateTodayLogs() {
    const todayStr = new Date().toDateString();
    this.foodLogs = this.allFoodLogs.filter(log => {
        return new Date(log.tanggal).toDateString() === todayStr;
    });
  }

  saveLogs() {
    localStorage.setItem(this.STORAGE_KEY_NEW, JSON.stringify(this.allFoodLogs));
    this.updateTodayLogs();
  }

  get groupedHistory() {
    const groups: { [date: string]: any[] } = {};
    const sortedLogs = [...this.allFoodLogs].sort((a,b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
    
    sortedLogs.forEach(log => {
        const dateStr = new Date(log.tanggal).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        if (!groups[dateStr]) groups[dateStr] = [];
        groups[dateStr].push(log);
    });
    
    return Object.keys(groups).map(date => ({
        date,
        logs: groups[date]
    }));
  }

  get groupedExerciseHistory() {
    const groups: { [date: string]: any[] } = {};
    const sortedLogs = [...this.allExerciseLogs].sort((a,b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
    
    sortedLogs.forEach(log => {
        const dateStr = new Date(log.tanggal).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        if (!groups[dateStr]) groups[dateStr] = [];
        groups[dateStr].push(log);
    });
    
    return Object.keys(groups).map(date => ({
        date,
        logs: groups[date]
    }));
  }

  getLogsByMeal(time: string) {
    return this.foodLogs.filter(log => log.waktuMakan === time);
  }

  editLog(log: any) {
    this.editingId = log.id;
    this.foodData = { ...log };
    if (this.content) {
      this.content.scrollToTop(500);
    }
  }

  cancelEdit() {
    this.editingId = null;
    this.foodData = {
      tanggal: new Date().toISOString(),
      waktuMakan: 'Pagi',
      namaMakanan: '',
      porsi: '',
      kategori: 'Karbohidrat'
    };
  }

  async submitForm() {
    if (!this.foodData.namaMakanan || !this.foodData.porsi) {
      const toast = await this.toastCtrl.create({
        message: 'Mohon lengkapi nama makanan dan porsi.',
        duration: 2000,
        color: 'warning',
        position: 'top'
      });
      toast.present();
      return;
    }

    const payload = {
      tanggal: this.foodData.tanggal.split('T')[0], // format date only
      waktu_makan: this.foodData.waktuMakan,
      nama_makanan: this.foodData.namaMakanan,
      porsi: this.foodData.porsi,
      kategori: this.foodData.kategori
    };

    if (this.editingId) {
      // UPDATE
      this.apiService.updateFoodLog(this.editingId, payload).subscribe({
        next: async (res) => {
          this.checkAndLoadLogs(); // Reload from DB
          this.editingId = null;
          const toast = await this.toastCtrl.create({
            message: 'Catatan diperbarui! 🎉',
            duration: 3000, color: 'success', position: 'top'
          });
          toast.present();
          this.cancelEdit();
        },
        error: async (err) => {
          const toast = await this.toastCtrl.create({
            message: 'Gagal memperbarui catatan.', duration: 2000, color: 'danger', position: 'top'
          });
          toast.present();
        }
      });
    } else {
      // CREATE
      this.apiService.addFoodLog(payload).subscribe({
        next: async (res) => {
          this.checkAndLoadLogs(); // Reload from DB
          const toast = await this.toastCtrl.create({
            message: 'Catatan makanan berhasil disimpan! 🎉',
            duration: 3000, color: 'success', position: 'top'
          });
          toast.present();
          this.cancelEdit();
        },
        error: async (err) => {
          const toast = await this.toastCtrl.create({
            message: 'Gagal menyimpan catatan.', duration: 2000, color: 'danger', position: 'top'
          });
          toast.present();
        }
      });
    }
  }

  // --- EXERCISE LOGIC ---

  checkAndLoadExerciseLogs() {
    this.apiService.getExerciseLogs().subscribe({
      next: (res: any[]) => {
        this.allExerciseLogs = res;
        this.updateTodayExerciseLogs();
      }
    });
  }

  updateTodayExerciseLogs() {
    const todayStr = new Date().toDateString();
    this.todayExerciseLogs = this.allExerciseLogs.filter(log => {
        return new Date(log.tanggal).toDateString() === todayStr;
    });
  }

  editExerciseLog(log: any) {
    this.editingExerciseId = log.id;
    this.exerciseData = { ...log };
    if (this.content) {
      this.content.scrollToTop(500);
    }
  }

  cancelExerciseEdit() {
    this.editingExerciseId = null;
    this.exerciseData = {
      tanggal: new Date().toISOString(),
      durasi: '',
      namaOlahraga: '',
      kalori: ''
    };
  }

  async submitExerciseForm() {
    if (!this.exerciseData.namaOlahraga || !this.exerciseData.durasi || !this.exerciseData.kalori) {
      const toast = await this.toastCtrl.create({
        message: 'Mohon lengkapi semua data olahraga.',
        duration: 2000, color: 'warning', position: 'top'
      });
      toast.present();
      return;
    }

    const payload = {
      tanggal: this.exerciseData.tanggal.split('T')[0],
      namaOlahraga: this.exerciseData.namaOlahraga,
      durasi: this.exerciseData.durasi,
      kalori: this.exerciseData.kalori
    };

    if (this.editingExerciseId) {
      // NOTE: We don't have updateExerciseLog in ApiService yet, so we delete and add for simplicity
      this.apiService.deleteExerciseLog(this.editingExerciseId).subscribe(() => {
        this.apiService.addExerciseLog(payload).subscribe({
          next: async () => {
            this.checkAndLoadExerciseLogs();
            const toast = await this.toastCtrl.create({
              message: 'Catatan olahraga diperbarui!',
              duration: 3000, color: 'success', position: 'top'
            });
            toast.present();
            this.cancelExerciseEdit();
          }
        });
      });
    } else {
      this.apiService.addExerciseLog(payload).subscribe({
        next: async () => {
          this.checkAndLoadExerciseLogs();
          const toast = await this.toastCtrl.create({
            message: 'Catatan olahraga disimpan! 💪',
            duration: 3000, color: 'success', position: 'top'
          });
          toast.present();
          this.cancelExerciseEdit();
        }
      });
    }
  }
}
