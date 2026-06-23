import { Component, OnInit } from '@angular/core';
import { NavController, AlertController, ToastController, LoadingController } from '@ionic/angular';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-pengaturan',
  templateUrl: './pengaturan.page.html',
  styleUrls: ['./pengaturan.page.scss'],
  standalone: false,
})
export class PengaturanPage implements OnInit {

  darkMode: boolean = false;
  selectedLang: string = 'id';
  
  isProfileModalOpen: boolean = false;
  userProfile: any = {
    namaLengkap: 'Pengguna',
    umur: 25,
    jenisKelamin: 'Pria',
    beratBadan: 65,
    tinggiBadan: 165,
    tujuan: 'lose'
  };

  constructor(
    private navCtrl: NavController,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private loadingCtrl: LoadingController,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    // Load dark mode preference
    const savedDark = localStorage.getItem('darkMode');
    this.darkMode = savedDark === 'true';
    this.applyDarkMode(this.darkMode);

    // Load language preference
    const savedLang = localStorage.getItem('appLang');
    if (savedLang) this.selectedLang = savedLang;

    // Load profile preference
    const savedProfile = localStorage.getItem('user_profile');
    if (savedProfile) {
      try {
        this.userProfile = { ...this.userProfile, ...JSON.parse(savedProfile) };
      } catch (e) {}
    }
  }

  toggleDarkMode(event: any) {
    this.darkMode = event.detail.checked;
    this.applyDarkMode(this.darkMode);
    localStorage.setItem('darkMode', String(this.darkMode));
  }

  applyDarkMode(enabled: boolean) {
    if (enabled) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }

  onLangChange(event: any) {
    this.selectedLang = event.detail.value;
    localStorage.setItem('appLang', this.selectedLang);
    this.showToast('Bahasa disimpan. Berlaku saat aplikasi dimuat ulang.');
  }

  openProfileModal() {
    this.isProfileModalOpen = true;
  }

  saveProfile() {
    if (!this.userProfile.namaLengkap || !this.userProfile.beratBadan || !this.userProfile.tinggiBadan) {
      this.showToast('Mohon lengkapi profil Anda.', 'warning');
      return;
    }
    localStorage.setItem('user_profile', JSON.stringify(this.userProfile));
    this.isProfileModalOpen = false;
    this.showToast('Profil Fisik berhasil disimpan! ✅', 'success');
  }



  async onResetData() {
    const alert = await this.alertCtrl.create({
      header: '⚠️ Hapus Semua Catatan',
      message: 'Semua catatan makan akan <strong>dihapus permanen</strong> dan tidak dapat dikembalikan. Yakin ingin melanjutkan?',
      cssClass: 'danger-alert',
      buttons: [
        {
          text: 'Batal',
          role: 'cancel',
        },
        {
          text: 'Hapus Semua',
          cssClass: 'danger-btn',
          handler: async () => {
            const loading = await this.loadingCtrl.create({ message: 'Menghapus data...' });
            await loading.present();

            this.apiService.resetFoodLogs().subscribe({
              next: async () => {
                await loading.dismiss();
                this.showToast('Semua catatan makan berhasil dihapus.', 'success');
              },
              error: async (err) => {
                await loading.dismiss();
                this.showToast('Gagal menghapus data. Coba lagi.', 'danger');
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }



  goBack() {
    this.navCtrl.back();
  }

  private async showToast(message: string, color: string = 'dark') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2500,
      position: 'bottom',
      color,
    });
    await toast.present();
  }
}
