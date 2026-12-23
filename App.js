import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  AppState,
  Animated,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as FileSystem from "expo-file-system/legacy";
import * as SecureStore from "expo-secure-store";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

const LIGHT_COLORS = {
  green: "#104F17",
  button: "#104F17",
  heroBackground: "#104F17",
  buttonText: "#FFFFFF",
  heroText: "#FFFFFF",
  greenLight: "#EAF4EA",
  ink: "#17221A",
  muted: "#6C786E",
  border: "#E5EBE5",
  background: "#F6F8F5",
  white: "#FFFFFF",
  amber: "#A65B00",
  red: "#A33434",
  heroEyebrow: "#6A9E6C",
  heroSubtitle: "#D8E9D8",
  setupBackground: "#FFF7E9",
  setupBorder: "#F3E2C2",
  gold: "#C58628",
  inputBackground: "#FCFDFC",
  dangerBackground: "#FFF1F1",
  articleIconBackground: "#FFF5E5",
  articleIcon: "#B97818",
  tabMuted: "#89938A",
  offlineBackground: "#FFF2D8",
  handle: "#CAD2CA",
  cardGreen: "#104F17",
  cardPurple: "#5752D8",
  cardPink: "#D52B79",
  cardTeal: "#079873",
  cardOrange: "#D97706",
  placeholder: "#98A39A",
};

const DARK_COLORS = {
  green: "#74C983",
  button: "#225F32",
  heroBackground: "#164B27",
  buttonText: "#FFFFFF",
  heroText: "#F2F8F3",
  greenLight: "#203D27",
  ink: "#EDF4EE",
  muted: "#A9B8AC",
  border: "#304137",
  background: "#101813",
  white: "#1A261E",
  amber: "#E7AB53",
  red: "#F28A8A",
  heroEyebrow: "#A8D5AE",
  heroSubtitle: "#E0EEE2",
  setupBackground: "#2B251A",
  setupBorder: "#51432C",
  gold: "#E1B75B",
  inputBackground: "#17221A",
  dangerBackground: "#351F20",
  articleIconBackground: "#342B1C",
  articleIcon: "#E3B95C",
  tabMuted: "#9EAAA1",
  offlineBackground: "#3A2D1A",
  handle: "#526156",
  cardGreen: "#164B27",
  cardPurple: "#4540B5",
  cardPink: "#A92260",
  cardTeal: "#08765D",
  cardOrange: "#A94F08",
  placeholder: "#83958A",
};

const ThemeContext = createContext(null);

function useAppTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("Komponen PosBunda harus berada di dalam ThemeContext.");
  return theme;
}

const PUBLIC_TABS = [
  { key: "home", label: "Beranda", icon: "⌂" },
  { key: "profile", label: "Profil", icon: "◉" },
  { key: "schedule", label: "Jadwal", icon: "▦" },
  { key: "kms", label: "KMS Warga", icon: "♡" },
  { key: "articles", label: "Artikel", icon: "▤" },
  { key: "contact", label: "Kontak", icon: "✆" },
];

const POSBUNDA_PHONE = "0812-0000-0000";
const API_TABLE_BY_RESOURCE = {
  orang_tua: "users_mobile",
};

function getApiTable(resource) {
  return API_TABLE_BY_RESOURCE[resource] || resource;
}

const ADMIN_TABS = [
  { key: "home", label: "Dashboard", icon: "⌂" },
  { key: "adminMenu", label: "CRUD Data", icon: "▣" },
];

const HEALTH_RESOURCES = [
  { key: "balita", label: "Data Balita", group: "Data Prasekolah" },
  { key: "tk_paud", label: "Data TK/PAUD", group: "Data Prasekolah" },
  { key: "praremaja", label: "Data Praremaja", group: "Data Sekolah" },
  { key: "sekolah", label: "Data Sekolah", group: "Data Sekolah" },
  { key: "remaja", label: "Data Remaja", group: "Data Sekolah" },
  { key: "dewasa", label: "Data Dewasa", group: "Pelayanan Kesehatan" },
  { key: "lansia", label: "Data Lansia", group: "Pelayanan Kesehatan" },
  { key: "pengaturan", label: "Pengaturan Posyandu", group: "Pengaturan Layanan" },
  { key: "pengaturan_stunting", label: "Pengaturan Stunting", group: "Pengaturan Layanan" },
  { key: "setting_halaman_depan", label: "Pengaturan Halaman Depan", group: "Konten Website" },
  { key: "ibu", label: "Data Ibu", group: "Pelayanan Kesehatan" },
  { key: "orang_tua", label: "Data Orang Tua", group: "Pelayanan Kesehatan" },
  { key: "imunisasi", label: "Imunisasi", group: "Pelayanan Kesehatan" },
  { key: "pertumbuhan", label: "Pertumbuhan", group: "Pelayanan Kesehatan" },
  { key: "riwayat_pelayanan", label: "Riwayat Pelayanan", group: "Pelayanan Kesehatan" },
  { key: "jadwal", label: "Jadwal Posyandu", group: "Pelayanan Kesehatan" },
];

const PETUGAS_RESTRICTED_RESOURCES = new Set([
  "pengaturan",
  "pengaturan_stunting",
  "setting_halaman_depan",
  "riwayat_pelayanan",
]);

const CRUD_HIDDEN_RESOURCES = new Set([
  "riwayat_pelayanan",
  "pengaturan_stunting",
  "pengaturan",
]);

const STORAGE_KEY = "posbunda-mobile-offline-v1";
const SESSION_STORAGE_KEY = "posbunda-mobile-session-v1";
const SESSION_MAX_AGE_MS = 5 * 60 * 60 * 1000;
const THEME_STORAGE_KEY = "posbunda-mobile-theme-v1";
const DEFAULT_API_BASE_URL = "https://posbunda.desapedawang.id";

const RECORD_TYPES = [
  {
    key: "balita",
    label: "Balita",
    fields: [
      { key: "namaIbu", label: "Nama orang tua" },
      { key: "nama", label: "Nama balita", required: true },
      { key: "nik", label: "NIK", keyboardType: "number-pad", maxLength: 16 },
      {
        key: "jenisKelamin",
        label: "Jenis kelamin",
        type: "select",
        options: [
          { label: "Laki-laki", value: "L" },
          { label: "Perempuan", value: "F" },
        ],
      },
      { key: "tglLahir", label: "Tanggal lahir (YYYY-MM-DD)", type: "date" },
      { key: "umur", label: "Usia", type: "age" },
      { key: "alamat", label: "Alamat", multiline: true },
    ],
  },
  {
    key: "praremaja",
    label: "Praremaja",
    fields: [
      { key: "nama", label: "Nama lengkap", required: true },
      { key: "nik", label: "NIK", keyboardType: "number-pad", maxLength: 16 },
      {
        key: "jenis_kelamin",
        label: "Jenis kelamin",
        type: "select",
        options: [
          { label: "Laki-laki", value: "L" },
          { label: "Perempuan", value: "P" },
        ],
      },
      { key: "tgl_lahir", label: "Tanggal lahir (YYYY-MM-DD)", type: "date" },
      { key: "tb", label: "Tinggi badan (cm)", type: "number" },
      { key: "bb", label: "Berat badan (kg)", type: "number" },
      { key: "tensi", label: "Tekanan darah" },
      { key: "lp", label: "Lingkar perut (cm)", type: "number" },
      { key: "lla", label: "LiLA (cm)", type: "number" },
      {
        key: "tb_u",
        label: "TB/U",
        type: "select",
        options: ["Normal", "Pendek", "Sangat Pendek", "Tinggi"],
      },
      { key: "tbc", label: "Skrining TBC" },
      { key: "alamat", label: "Alamat", multiline: true },
      { key: "keterangan", label: "Keterangan", multiline: true },
    ],
  },
  {
    key: "sekolah",
    label: "Sekolah",
    fields: [
      { key: "nama", label: "Nama lengkap", required: true },
      { key: "nik", label: "NIK", keyboardType: "number-pad", maxLength: 16 },
      {
        key: "jenjang_sekolah",
        label: "Jenjang",
        type: "select",
        required: true,
        options: ["SD", "SMP", "SMA"],
      },
      {
        key: "jenis_kelamin",
        label: "Jenis kelamin",
        type: "select",
        options: [
          { label: "Laki-laki", value: "L" },
          { label: "Perempuan", value: "P" },
        ],
      },
      { key: "tgl_lahir", label: "Tanggal lahir", type: "date" },
      { key: "tb", label: "Tinggi badan (cm)", type: "number" },
      { key: "bb", label: "Berat badan (kg)", type: "number" },
      { key: "tensi", label: "Tekanan darah" },
      { key: "lp", label: "Lingkar perut (cm)", type: "number" },
      { key: "lla", label: "LiLA (cm)", type: "number" },
      { key: "tbc", label: "Skrining TBC" },
      { key: "alamat", label: "Alamat", multiline: true },
      { key: "keterangan", label: "Keterangan", multiline: true },
    ],
  },
  {
    key: "remaja",
    label: "Remaja",
    fields: [
      { key: "nama", label: "Nama lengkap", required: true },
      { key: "nik", label: "NIK", keyboardType: "number-pad", maxLength: 16 },
      { key: "alamat", label: "Alamat", multiline: true },
      {
        key: "jenis_kelamin",
        label: "Jenis kelamin",
        type: "select",
        options: [
          { label: "Laki-laki", value: "L" },
          { label: "Perempuan", value: "P" },
        ],
      },
      { key: "tgl_lahir", label: "Tanggal lahir", type: "date", required: true },
      { key: "usia", label: "Usia", type: "age" },
      { key: "tb", label: "TB (cm)", type: "number" },
      { key: "bb", label: "Berat badan (kg)", type: "number" },
      { key: "tensi", label: "Tekanan darah" },
      { key: "lla", label: "LiLA (cm)", type: "number" },
      { key: "lp", label: "Lingkar perut (cm)", type: "number" },
      {
        key: "tb_u",
        label: "TB/U",
        type: "select",
        options: ["Normal", "Pendek", "Sangat Pendek", "Tinggi"],
      },
      { key: "tbc", label: "Skrining TBC" },
      { key: "keterangan", label: "Keterangan", multiline: true },
    ],
  },
  {
    key: "dewasa",
    label: "Dewasa",
    fields: [
      { key: "nama", label: "Nama", required: true },
      { key: "nik", label: "NIK", keyboardType: "number-pad", maxLength: 16 },
      { key: "tgl_lahir", label: "Tanggal lahir", type: "date", required: true },
      { key: "usia", label: "Usia", type: "age" },
      {
        key: "jenis_kelamin",
        label: "Jenis kelamin",
        type: "select",
        options: [
          { label: "Laki-laki", value: "L" },
          { label: "Perempuan", value: "P" },
        ],
      },
      { key: "bb", label: "BB (kg)", type: "number" },
      { key: "tb", label: "TB (cm)", type: "number" },
      { key: "lila", label: "LiLA (cm)", type: "number" },
      { key: "lp", label: "Lingkar perut (cm)", type: "number" },
      { key: "tensi", label: "Tensi" },
      { key: "gula_darah", label: "Gula darah (mg/dL)", type: "number" },
      { key: "asam_urat", label: "Asam urat (mg/dL)", type: "number" },
      { key: "kolesterol", label: "Kolesterol (mg/dL)", type: "number" },
      {
        key: "tbc",
        label: "TBC",
        type: "select",
        options: ["Negatif", "Positif", "Suspek"],
      },
      { key: "alamat", label: "Alamat", multiline: true },
      { key: "keterangan", label: "Keterangan", multiline: true },
    ],
  },
  {
    key: "lansia",
    label: "Lansia",
    fields: [
      { key: "nama", label: "Nama lengkap", required: true },
      { key: "nik", label: "NIK", keyboardType: "number-pad", maxLength: 30 },
      {
        key: "jenis_kelamin",
        label: "Jenis kelamin",
        type: "select",
        options: [
          { label: "Laki-laki", value: "L" },
          { label: "Perempuan", value: "P" },
        ],
      },
      { key: "tgl_lahir", label: "Tanggal lahir", type: "date" },
      { key: "usia", label: "Usia", type: "number" },
      { key: "tb", label: "Tinggi badan (cm)", type: "number" },
      { key: "bb", label: "Berat badan (kg)", type: "number" },
      { key: "tensi", label: "Tekanan darah" },
      { key: "lp", label: "Lingkar perut (cm)", type: "number" },
      { key: "lila", label: "LiLA (cm)", type: "number" },
      { key: "gula_darah", label: "Gula darah (mg/dL)", type: "number" },
      { key: "asam_urat", label: "Asam urat (mg/dL)", type: "number" },
      { key: "kolesterol", label: "Kolesterol (mg/dL)", type: "number" },
      { key: "tbc", label: "Skrining TBC" },
      { key: "alamat", label: "Alamat", multiline: true },
      { key: "keterangan", label: "Keterangan", multiline: true },
    ],
  },
  {
    key: "tk_paud",
    label: "TK/PAUD",
    fields: [
      { key: "nama", label: "Nama lengkap", required: true },
      { key: "nik", label: "NIK", keyboardType: "number-pad", maxLength: 16 },
      {
        key: "jenis_kelamin",
        label: "Jenis kelamin",
        type: "select",
        options: [
          { label: "Laki-laki", value: "L" },
          { label: "Perempuan", value: "P" },
        ],
      },
      { key: "tgl_lahir", label: "Tanggal lahir", type: "date" },
      {
        key: "jenjang",
        label: "Jenjang",
        type: "select",
        required: true,
        options: ["TK", "PAUD", "KB"],
      },
      { key: "nama_orang_tua", label: "Nama orang tua" },
      { key: "alamat", label: "Alamat", multiline: true },
    ],
  },
  {
    key: "orang_tua",
    label: "Data Orang Tua",
    fields: [
      { key: "nama_lengkap", label: "Nama orang tua", required: true },
      { key: "alamat", label: "Alamat", multiline: true },
      { key: "no_hp", label: "Nomor HP", keyboardType: "phone-pad" },
    ],
  },
  {
    key: "pertumbuhan",
    label: "Pertumbuhan",
    fields: [
      { key: "balitaId", label: "Nama balita", type: "child", required: true },
      { key: "tanggal", label: "Tanggal ukur (YYYY-MM-DD)", type: "date", required: true },
      { key: "berat", label: "Berat (kg)", type: "number" },
      { key: "tinggi", label: "Tinggi (cm)", type: "number" },
      { key: "lingkarKepala", label: "Lingkar kepala (cm)", type: "number" },
      { key: "lila", label: "LiLa (cm)", type: "number" },
    ],
  },
  {
    key: "imunisasi",
    label: "Imunisasi",
    fields: [
      { key: "balitaId", label: "Nama balita", type: "child", required: true },
      { key: "tanggal", label: "Tanggal periksa", type: "date", required: true },
      { key: "jenis", label: "Jenis vaksin", required: true },
      { key: "petugas", label: "Petugas" },
    ],
  },
  {
    key: "ibu",
    label: "Data Ibu",
    fields: [
      { key: "nama", label: "Nama ibu", required: true },
      { key: "nik", label: "NIK", keyboardType: "number-pad", maxLength: 16 },
      { key: "alamat", label: "Alamat", multiline: true },
      { key: "tgl_lahir", label: "Tanggal lahir (YYYY-MM-DD)", type: "date" },
      { key: "usia", label: "Usia", type: "age" },
      {
        key: "status",
        label: "Status",
        type: "select",
        required: true,
        options: ["Hamil", "Nifas", "Menyusui"],
      },
      { key: "hpht", label: "HPHT (YYYY-MM-DD)", type: "date" },
      { key: "noHp", label: "Nomor HP", keyboardType: "phone-pad" },
      { key: "bb", label: "Berat badan (kg)", type: "number" },
      { key: "tb", label: "Tinggi badan (cm)", type: "number" },
      { key: "lila", label: "LiLA (cm)", type: "number" },
      { key: "lp", label: "Lingkar perut (cm)", type: "number" },
      { key: "tfu", label: "TFU (cm)", type: "number" },
      { key: "tensi", label: "Tekanan darah" },
      { key: "gula_darah", label: "Gula darah (mg/dL)", type: "number" },
      { key: "asam_urat", label: "Asam urat (mg/dL)", type: "number" },
      { key: "kolesterol", label: "Kolesterol (mg/dL)", type: "number" },
      {
        key: "tbc",
        label: "Skrining TBC",
        type: "select",
        options: ["Negatif", "Positif", "Suspek"],
      },
      { key: "obat_obatan", label: "Obat-obatan", multiline: true },
    ],
  },
  {
    key: "jadwal",
    label: "Jadwal Posyandu",
    fields: [
      { key: "nama_kegiatan", label: "Nama kegiatan", required: true },
      {
        key: "tanggal",
        label: "Tanggal kegiatan dilaksanakan",
        type: "date",
        required: true,
      },
      { key: "jam", label: "Jam" },
      { key: "lokasi", label: "Lokasi" },
    ],
  },
];

const EMPTY_RECORDS = {
  balita: [],
  orang_tua: [],
  praremaja: [],
  tk_paud: [],
  sekolah: [],
  remaja: [],
  dewasa: [],
  lansia: [],
  pengaturan: [],
  pengaturan_stunting: [],
  setting_halaman_depan: [],
  pertumbuhan: [],
  riwayat_pelayanan: [],
  imunisasi: [],
  ibu: [],
  jadwal: [],
};

const RECORD_FILTER_DEFINITIONS = {
  balita: [{ key: "alamat", label: "Alamat" }, { key: "pos", label: "POS" }],
  tk_paud: [
    { key: "alamat", label: "Alamat" },
    {
      key: "jenis_kelamin",
      label: "Jenis Kelamin",
      options: [
        { label: "Laki-laki", value: "L" },
        { label: "Perempuan", value: "P" },
      ],
    },
  ],
  praremaja: [
    { key: "alamat", label: "Alamat" },
    {
      key: "jenis_kelamin",
      label: "Jenis Kelamin",
      options: [
        { label: "Laki-laki", value: "L" },
        { label: "Perempuan", value: "P" },
      ],
    },
    {
      key: "tbc",
      label: "Status TBC",
      options: ["Negatif", "Positif", "Suspek"],
    },
  ],
  sekolah: [
    { key: "alamat", label: "Alamat" },
    {
      key: "jenis_kelamin",
      label: "Jenis Kelamin",
      options: [
        { label: "Laki-laki", value: "L" },
        { label: "Perempuan", value: "P" },
      ],
    },
    {
      key: "jenjang_sekolah",
      label: "Jenjang Sekolah",
      options: ["SD", "SMP", "SMA"],
    },
  ],
  remaja: [
    { key: "alamat", label: "Alamat" },
    {
      key: "jenis_kelamin",
      label: "Jenis Kelamin",
      options: [
        { label: "Laki-laki", value: "L" },
        { label: "Perempuan", value: "P" },
      ],
    },
    {
      key: "tbc",
      label: "Status TBC",
      options: ["Negatif", "Positif", "Suspek"],
    },
  ],
  dewasa: [
    { key: "alamat", label: "Alamat" },
    {
      key: "jenis_kelamin",
      label: "Jenis Kelamin",
      options: [
        { label: "Laki-laki", value: "L" },
        { label: "Perempuan", value: "P" },
      ],
    },
    {
      key: "tbc",
      label: "Status TBC",
      options: ["Negatif", "Positif", "Suspek"],
    },
  ],
  lansia: [{ key: "alamat", label: "Alamat" }, { key: "pos", label: "POS" }],
  ibu: [
    {
      key: "status",
      label: "Status Ibu",
      options: ["Hamil", "Menyusui", "Nifas"],
    },
    { key: "alamat", label: "Alamat" },
  ],
  orang_tua: [{ key: "alamat", label: "Alamat" }],
  pertumbuhan: [{ key: "pos", label: "POS" }],
  imunisasi: [{ key: "pos", label: "POS" }],
};

const RESOURCE_FIELD_ORDER = {
  balita: [
    "user_mobile_id",
    "namaIbu",
    "nama_orang_tua",
    "nama",
    "nik",
    "jenisKelamin",
    "jenis_kelamin",
    "tglLahir",
    "tgl_lahir",
    "umur",
    "alamat",
  ],
  remaja: [
    "nama",
    "nik",
    "alamat",
    "jenis_kelamin",
    "tgl_lahir",
    "usia",
    "tb",
    "bb",
    "tensi",
    "lla",
    "lila",
    "lp",
    "tb_u",
    "tbc",
    "keterangan",
  ],
  dewasa: [
    "nama",
    "nik",
    "tgl_lahir",
    "usia",
    "jenis_kelamin",
    "bb",
    "tb",
    "lila",
    "lp",
    "tensi",
    "gula_darah",
    "asam_urat",
    "kolesterol",
    "tbc",
    "alamat",
    "keterangan",
  ],
  ibu: [
    "nama",
    "nik",
    "alamat",
    "tgl_lahir",
    "usia",
    "status",
    "hpht",
    "noHp",
    "bb",
    "tb",
    "lila",
    "lp",
    "tfu",
    "tensi",
    "gula_darah",
    "asam_urat",
    "kolesterol",
    "tbc",
    "obat_obatan",
  ],
};

function normalizeResourceSchema(resource, definition) {
  const rawFields = Array.isArray(definition)
    ? definition
    : [definition?.fields, definition?.columns, definition?.schema].find(
        Array.isArray,
      );
  if (!Array.isArray(rawFields)) {
    throw new Error(`Metadata kolom untuk ${resource} tidak valid.`);
  }

  const hasUserMobileParentField = rawFields.some((field) => {
    if (typeof field === "string") return field === "user_mobile_id";
    return (
      field?.name ||
      field?.key ||
      field?.Field ||
      field?.field ||
      field?.column_name ||
      field?.COLUMN_NAME
    ) === "user_mobile_id";
  });
  const rawBalitaGenderKeys = rawFields
    .map((field) =>
      typeof field === "string"
        ? field
        : field?.name ||
          field?.key ||
          field?.Field ||
          field?.field ||
          field?.column_name ||
          field?.COLUMN_NAME,
    )
    .filter(
      (key) =>
        typeof key === "string" &&
        key.toLowerCase().replace(/[^a-z0-9]/g, "") === "jeniskelamin",
    );
  const preferredBalitaGenderKey =
    rawBalitaGenderKeys.find((key) => key.toLowerCase() === "jenis_kelamin") ||
    rawBalitaGenderKeys[0];
  const resourceInfo = HEALTH_RESOURCES.find((item) => item.key === resource);
  const fields = rawFields
    .filter(
      (field) =>
        field &&
        (typeof field === "string" ||
          (!field.readOnly &&
            !field.generated &&
            !String(field.Extra || "").toLowerCase().includes("auto_increment"))),
    )
    .map((field) => {
      const key =
        typeof field === "string"
          ? field
          : field.name ||
            field.key ||
            field.Field ||
            field.field ||
            field.column_name ||
            field.COLUMN_NAME;
      if (typeof key !== "string" || !key) {
        throw new Error(`Metadata ${resource} memiliki kolom tanpa nama.`);
      }

      const fieldInfo = typeof field === "string" ? { name: field } : field;
      const rawType = String(
        fieldInfo.type ||
          fieldInfo.Type ||
          fieldInfo.data_type ||
          fieldInfo.DATA_TYPE ||
          "text",
      ).toLowerCase();
      const label = fieldInfo.label || fieldInfo.Label || key.replace(/_/g, " ");
      const descriptor = `${key} ${label}`.toLowerCase();
      let type = "text";
      if (fieldInfo.relation === "balita") {
        type = "child";
      } else if (
        /^(tinyint|smallint|mediumint|int|integer|bigint|decimal|numeric|float|double|number)(\(|$)/.test(
          rawType,
        )
      ) {
        type = "number";
      } else if (["date", "datetime", "timestamp"].includes(rawType)) {
        type = "date";
      } else if (
        /^(enum|set)\b/.test(rawType) ||
        ["select", "boolean"].includes(rawType)
      ) {
        type = "select";
      } else if (["textarea", "multiline"].includes(rawType)) {
        type = "multiline";
      }
      if (isBirthDateField({ key, label })) type = "date";
      if (
        resource !== "lansia" &&
        ["usia", "umur"].includes(key.toLowerCase())
      ) {
        type = "age";
      }

      let options = Array.isArray(fieldInfo.options || fieldInfo.enumValues)
        ? fieldInfo.options || fieldInfo.enumValues
        : rawType === "boolean"
          ? [
              { label: "Ya", value: true },
              { label: "Tidak", value: false },
            ]
          : [];
      if (/jenjang|tingkat/.test(descriptor)) {
        if (resource === "tk_paud") options = ["TK", "PAUD", "KB"];
        else if (["praremaja", "remaja", "sekolah"].includes(resource)) {
          options = ["SD", "SMP", "SMA"];
        }
        if (options.length) type = "select";
      }
      if (/tb[_\s/-]*u|tinggi.*umur/.test(descriptor)) {
        type = "select";
        options = ["Normal", "Pendek", "Sangat Pendek", "Tinggi"];
      }
      if (/jenis.?kelamin|gender/.test(descriptor)) {
        type = "select";
        options = [
          { label: "Laki-laki", value: "L" },
          { label: "Perempuan", value: "P" },
        ];
      }
      if (resource === "ibu" && key.toLowerCase() === "status") {
        type = "select";
        options = ["Hamil", "Nifas", "Menyusui"];
      }
      if (/\btbc\b|tuberkulosis/i.test(descriptor)) {
        type = "select";
        options = ["Negatif", "Positif", "Suspek"];
      }

      const normalizedLabel =
        resource === "balita" &&
        ["user_mobile_id", "namaIbu", "nama_orang_tua"].includes(key)
          ? "Nama orang tua"
          : resource === "balita" && key.toLowerCase() === "nama"
            ? "Nama balita"
            : resource === "imunisasi" && key.toLowerCase() === "tanggal"
              ? "Tanggal periksa"
              : resource === "jadwal" && key.toLowerCase() === "tanggal"
                ? "Tanggal kegiatan dilaksanakan"
                : type === "child"
                  ? "Nama balita"
                  : resource === "imunisasi" && key === "jenis"
                    ? "Jenis vaksin"
                    : /tb[_\s/-]*u|tinggi.*umur/i.test(descriptor)
                      ? "TB/U"
                      : /(^|[^a-z])lp([^a-z]|$)/i.test(`${key} ${label}`)
                        ? "Lingkar perut"
                        : /(^|[^a-z])(lla|lila)([^a-z]|$)/i.test(
                            `${key} ${label}`,
                          )
                          ? "LiLA"
                          : label;

      return {
        ...fieldInfo,
        key,
        name: key,
        label: normalizedLabel,
        type,
        required:
          Boolean(fieldInfo.required) ||
          String(fieldInfo.Null || "").toUpperCase() === "NO",
        options,
        multiline: type === "multiline" || Boolean(fieldInfo.multiline),
      };
    })
    .filter((field) => {
      const normalizedKey = field.key.toLowerCase().replace(/[^a-z0-9]/g, "");
      const normalizedLabel = field.label
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      if (
        ["id", "createdat", "updatedat"].includes(normalizedKey) ||
        [
          "petugasid",
          "idpetugas",
          "dipindahkanke",
          "dipindahke",
          "dipindahkanpada",
          "dipindahpada",
        ].some(
          (name) =>
            normalizedKey.includes(name) || normalizedLabel.includes(name),
        )
      ) {
        return false;
      }
      if (
        resource === "balita" &&
        normalizedKey === "namaibu" &&
        hasUserMobileParentField
      ) {
        return false;
      }
      if (
        resource === "balita" &&
        normalizedKey === "jeniskelamin" &&
        field.key.toLowerCase() !== preferredBalitaGenderKey?.toLowerCase()
      ) {
        return false;
      }
      if (
        ["imunisasi", "pertumbuhan"].includes(resource) &&
        normalizedKey === "namabalita"
      ) {
        return false;
      }
      return !(
        ["praremaja", "remaja"].includes(resource) &&
        (normalizedKey === "tfu" || /\btfu\b/i.test(field.label))
      );
    });

  const preferredOrder = RESOURCE_FIELD_ORDER[resource];
  if (preferredOrder) {
    const positions = new Map(
      preferredOrder.map((key, index) => [key.toLowerCase(), index]),
    );
    fields.sort((left, right) => {
      const leftPosition = positions.get(left.key.toLowerCase());
      const rightPosition = positions.get(right.key.toLowerCase());
      if (leftPosition === undefined) return rightPosition === undefined ? 0 : 1;
      if (rightPosition === undefined) return -1;
      return leftPosition - rightPosition;
    });
  }

  if (fields.length === 0) {
    throw new Error(`Metadata ${resource} tidak memiliki kolom yang dapat diisi.`);
  }

  return {
    key: resource,
    label:
      (!Array.isArray(definition) && definition.label) ||
      resourceInfo?.label ||
      resource,
    fields,
  };
}

function isBirthDateField(field) {
  return /(?:tgl|tanggal|date)[\s_-]*lahir|lahir.*(?:tgl|tanggal|date)|date.?of.?birth/i.test(
    `${field.key || ""} ${field.label || ""}`,
  );
}

function isParentField(resource, field) {
  return (
    resource === "balita" &&
    (/user_mobile_id/i.test(field.key || field.name || "") ||
      /orang[\s_-]*tua|nama[\s_-]*ibu/i.test(
      `${field.key || ""} ${field.label || ""}`,
      ))
  );
}

function getParentName(parent) {
  return String(
    parent.nama_orang_tua ||
    parent.namaOrangTua ||
    parent.nama_ortu ||
    parent.nama_orangtua ||
    parent.nama_ibu ||
    parent.namaIbu ||
    parent.nama_lengkap ||
    parent.nama ||
    parent.name ||
    "",
  );
}

function getParentReference(parent) {
  return (
    parent._serverId ||
    parent.id_orang_tua ||
    parent.orang_tua_id ||
    parent.id ||
    parent._localId
  );
}

function getParentFieldValue(parent, field) {
  const key = field.key || field.name || "";
  return /(?:^id[_A-Z]|[_]id$|Id$)/i.test(key)
    ? getParentReference(parent)
    : getParentName(parent);
}

function findParentRecord(parents, field, value) {
  const search = String(value || "").trim().toLowerCase();
  if (!search) return null;
  return parents.find(
    (parent) =>
      String(getParentFieldValue(parent, field) || "").toLowerCase() === search ||
      String(getParentName(parent) || "").toLowerCase() === search ||
      String(getParentReference(parent) || "") === search,
  );
}

function getDateOnly(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDatePickerValue(value) {
  if (!isValidDateOnly(String(value || ""))) return new Date();
  const [year, month, day] = String(value).split("-").map(Number);
  return new Date(year, month - 1, day);
}

function getAgeLabel(dateValue) {
  if (!isValidDateOnly(String(dateValue || ""))) return "";
  const [year, month, day] = String(dateValue).split("-").map(Number);
  const today = new Date();
  let months =
    (today.getFullYear() - year) * 12 + today.getMonth() + 1 - month;
  if (today.getDate() < day) months -= 1;
  if (months < 0) return "";
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  return years
    ? `${years} tahun${remainingMonths ? ` ${remainingMonths} bulan` : ""}`
    : `${months} bulan`;
}

function inferResourceSchema(resource, row) {
  const fields = Object.entries(row || {})
    .filter(([name]) => !name.startsWith("_"))
    .filter(
      ([name]) =>
        !["id", "created_at", "updated_at", "deleted_at"].includes(
          name.toLowerCase(),
        ),
    )
    .map(([name, value]) => {
      const lowerName = name.toLowerCase();
      const type =
        /(^|_)(tanggal|tgl|date|lahir)(_|$)/.test(lowerName) ||
        lowerName.endsWith("_at")
          ? "date"
          : typeof value === "number"
            ? "number"
            : typeof value === "boolean"
              ? "select"
              : /catatan|alamat|keterangan|deskripsi/.test(lowerName)
                ? "multiline"
                : "text";
      return {
        name,
        label: name.replace(/_/g, " "),
        type,
        required: false,
      };
    });

  if (!fields.length) return null;
  return normalizeResourceSchema(resource, { fields });
}

function createLocalId() {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function decodeServerRows(table, rows, currentRecords) {
  const existingByServerId = new Map(
    (currentRecords[table] || [])
      .filter((row) => row._serverId)
      .map((row) => [String(row._serverId), row]),
  );
  const pendingRows = (currentRecords[table] || []).filter(
    (row) => row._syncState !== "synced",
  );
  const pendingByServerId = new Map(
    pendingRows
      .filter((row) => row._serverId)
      .map((row) => [String(row._serverId), row]),
  );
  const pendingDeletes = new Set(
    pendingRows
      .filter((row) => row._syncState === "pending_delete")
      .map((row) => String(row._serverId)),
  );
  const remoteRows = rows
    .filter((row) => !pendingDeletes.has(String(row.id)))
    .map((row) => {
      const local = pendingByServerId.get(String(row.id));
      const existing = existingByServerId.get(String(row.id));
      const child =
        table === "pertumbuhan" || table === "imunisasi"
          ? getChildByReference(
              currentRecords,
              row.balitaId || row.balita_id || row.id_balita,
            )
          : null;
      return (
        local || {
          ...row,
          _localId: existing?._localId || `${table}-${row.id}`,
          _serverId: Number(row.id),
          _syncState: "synced",
          ...(child ? { _balitaLocalId: child._localId } : {}),
        }
      );
    });
  const remoteIds = new Set(remoteRows.map((row) => String(row._serverId)));
  const pendingLocalRows = pendingRows.filter(
    (row) => !row._serverId || !remoteIds.has(String(row._serverId)),
  );
  return [...pendingLocalRows, ...remoteRows];
}

function getChildByReference(records, reference) {
  if (reference == null || reference === "") return null;
  const references = Array.isArray(reference) ? reference : [reference];
  return (records.balita || []).find((child) =>
    references.some(
      (value) =>
        child._localId === String(value) ||
        String(child._serverId || "") === String(value) ||
        String(child.id || "") === String(value),
    ),
  );
}

function getRecordExportColumns(config, rows, recordData) {
  return config.fields
    .map((field) => {
      const sourceKey = field.key || field.name;
      const isRelation = field.type === "child";
      return {
        key: isRelation ? `__child_${sourceKey}` : sourceKey,
        label: field.label || sourceKey,
        isRelation,
        getValue: isRelation
          ? (row) =>
              getChildByReference(recordData, [
                row._balitaLocalId,
                row[sourceKey],
                row.balitaId,
              ])?.nama
          : (row) => row[sourceKey],
      };
    })
    .filter(({ key, label, isRelation }) => {
      if (isRelation) return true;
      const normalizedKey = String(key).toLowerCase().replace(/[^a-z0-9]/g, "");
      const normalizedLabel = String(label).toLowerCase().replace(/[^a-z0-9]/g, "");
      const isDatabaseId =
        normalizedKey === "id" ||
        normalizedKey.startsWith("id") ||
        normalizedKey.endsWith("id");
      const isRowNumber =
        /^(no|nomor)(urut|baris|row)?$/.test(normalizedKey) ||
        /^(no|nomor)(urut|baris|row)?$/.test(normalizedLabel);
      return !isDatabaseId && !isRowNumber;
    })
    .filter(({ getValue }) =>
      rows.some((row) => {
        const value = getValue(row);
        return value != null && value !== "";
      }),
    );
}

function makeServerPayload(
  table,
  record,
  records,
  user,
  configOverride,
  serverId = null,
) {
  const config =
    configOverride || RECORD_TYPES.find((item) => item.key === table);
  if (!config) throw new Error("Jenis data tidak didukung.");

  const payload = {};
  for (const field of config.fields) {
    const key = field.key || field.name;
    if (field.type === "age") continue;
    if (field.type === "child") {
      const child = getChildByReference(records, [
        record._balitaLocalId,
        record.balitaId,
      ]);
      if (!child || !child._serverId) {
        throw new Error(
          "Data balita terkait belum tersinkron. Sinkronkan data balita terlebih dahulu.",
        );
      }
      payload[field.name || key] = child._serverId;
      if (field.displayNameColumn) {
        payload[field.displayNameColumn] = child.nama;
      } else if (table === "pertumbuhan" || table === "imunisasi") {
        payload.namaBalita = child.nama;
      }
      continue;
    }
    payload[field.name || key] =
      record[key] === undefined || record[key] === ""
        ? null
        : record[key];
  }

  if (table === "balita" && user?.role === "petugas_posyandu") {
    payload.petugas_id = user.id;
  }
  if (table === "lansia" && user?.role === "petugas_posyandu") {
    payload.petugas_id = user.id;
  }
  if (serverId) payload.id = serverId;
  return payload;
}

function getChildNutritionStatus(child, records) {
  const childId = child._serverId || child.id;
  const growthRecords = (records.pertumbuhan || [])
    .filter((entry) => entry._syncState !== "pending_delete")
    .filter((entry) => {
      const relatedId =
        entry.balitaId || entry.balita_id || entry.id_balita || entry.child_id;
      return (
        entry._balitaLocalId === child._localId ||
        (relatedId != null && String(relatedId) === String(childId))
      );
    })
    .sort((left, right) =>
      String(right.tanggal || right.created_at || "").localeCompare(
        String(left.tanggal || left.created_at || ""),
      ),
    );
  const latestGrowth = growthRecords[0];
  const values = [
    child.status_gizi,
    child.statusGizi,
    child.status_gizi_balita,
    child.klasifikasi_gizi,
    child.kategori_gizi,
    ...(growthRecords.length
      ? [
          latestGrowth.status_gizi,
          latestGrowth.statusGizi,
          latestGrowth.status,
          latestGrowth.status_gizi_balita,
          latestGrowth.klasifikasi_gizi,
          latestGrowth.kategori_gizi,
          latestGrowth.status_stunting,
        ]
      : []),
  ]
    .filter((value) => value != null && String(value).trim())
    .map((value) => String(value).trim().toLowerCase());

  for (const value of values) {
    if (/risiko|resiko|risk/.test(value)) return "risiko";
    if (/stunt/.test(value)) return "stunting";
    if (/normal|gizi baik/.test(value)) return "normal";
  }

  if (!latestGrowth) return "belum_diketahui";
  const height = Number(latestGrowth.tinggi ?? latestGrowth.tb);
  const birthValue = String(child.tglLahir || child.tgl_lahir || "").slice(0, 10);
  const measureValue = String(
    latestGrowth.tanggal || latestGrowth.created_at || "",
  ).slice(0, 10);
  if (!Number.isFinite(height) || height <= 0 || !birthValue || !measureValue) {
    return "belum_diketahui";
  }

  const birthDate = new Date(`${birthValue}T00:00:00`);
  const measureDate = new Date(`${measureValue}T00:00:00`);
  if (
    Number.isNaN(birthDate.getTime()) ||
    Number.isNaN(measureDate.getTime())
  ) {
    return "belum_diketahui";
  }

  let ageMonths =
    (measureDate.getFullYear() - birthDate.getFullYear()) * 12 +
    measureDate.getMonth() -
    birthDate.getMonth();
  if (measureDate.getDate() < birthDate.getDate()) ageMonths -= 1;
  if (ageMonths < 0) return "belum_diketahui";

  const gender = String(
    child.jenisKelamin || child.jenis_kelamin || "",
  ).toUpperCase();
  const expectedGender = /^(F|P|PEREMPUAN|FEMALE|WANITA)$/.test(gender)
    ? "P"
    : /^(L|M|LAKI-LAKI|MALE|PRIA)$/.test(gender)
      ? "L"
      : "";
  if (!expectedGender) return "belum_diketahui";

  const standards = (records.pengaturan_stunting || [])
    .filter(
      (standard) =>
        String(standard.jenis_kelamin || "").toUpperCase() === expectedGender &&
        standard.usia_bulan_mulai != null &&
        standard.nilai_sd_m2 != null &&
        Number.isFinite(Number(standard.usia_bulan_mulai)) &&
        Number.isFinite(Number(standard.nilai_sd_m2)),
    )
    .sort(
      (left, right) =>
        Number(left.usia_bulan_mulai) - Number(right.usia_bulan_mulai),
    );
  if (!standards.length) return "belum_diketahui";

  let threshold = Number(standards[0].nilai_sd_m2);
  for (const standard of standards) {
    if (ageMonths >= Number(standard.usia_bulan_mulai)) {
      threshold = Number(standard.nilai_sd_m2);
    } else {
      break;
    }
  }

  if (height < threshold) return "stunting";
  if (height < threshold + 3.4) return "risiko";
  return "normal";
}

function getChildNutritionStatusLabel(status) {
  if (status === "normal") return "Normal";
  if (status === "risiko") return "Risiko";
  if (status === "stunting") return "Stunting";
  return "Belum ada data";
}

function normalizeRecordFilterText(value) {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function normalizeRecordFilterGender(value) {
  const gender = String(value ?? "").trim().toUpperCase();
  if (/^(P|F|PEREMPUAN|FEMALE|WANITA)$/.test(gender)) return "P";
  if (/^(L|M|LAKI-LAKI|MALE|PRIA)$/.test(gender)) return "L";
  return gender;
}

function getRecordFilterFieldValue(row, filterKey, petugasPosMap) {
  if (filterKey === "pos") {
    return (
      row.pos_tugas ||
      row.pos ||
      petugasPosMap.get(String(row.petugas_id ?? row.petugasId ?? "")) ||
      ""
    );
  }
  if (filterKey === "jenis_kelamin") {
    return row.jenis_kelamin || row.jenisKelamin || "";
  }
  if (filterKey === "jenjang_sekolah") {
    return row.jenjang_sekolah || row.jenjang || "";
  }
  return row[filterKey] ?? "";
}

function filterRecordRows(resource, rows, options) {
  const {
    selectedFilters,
    balitaStatusFilter,
    recordData,
    petugasPosMap,
  } = options;
  return rows.filter((row) => {
    if (
      resource === "balita" &&
      balitaStatusFilter !== "semua" &&
      getChildNutritionStatus(row, recordData) !== balitaStatusFilter
    ) {
      return false;
    }
    return (RECORD_FILTER_DEFINITIONS[resource] || []).every((filter) => {
      const selected = selectedFilters[filter.key];
      if (!selected) return true;
      const rowValue = getRecordFilterFieldValue(
        row,
        filter.key,
        petugasPosMap,
      );
      const normalize =
        filter.key === "jenis_kelamin"
          ? normalizeRecordFilterGender
          : normalizeRecordFilterText;
      return normalize(rowValue) === normalize(selected);
    });
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeCsv(value) {
  const text = String(value ?? "");
  const safeText =
    typeof value === "string" && /^[\t\r\n ]*[=+\-@]/.test(text)
      ? `'${text}`
      : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

function formatDate(value) {
  if (!value) return "Tanggal belum tersedia";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function timeText(value) {
  if (!value) return "";
  return String(value).slice(0, 5);
}

function localDateKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function isValidDateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

async function getJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.headers || {}),
    },
  });
  let payload;
  try {
    const body = response.status === 204 ? "" : await response.text();
    if (!body.trim()) {
      payload = {};
    } else {
      try {
        payload = JSON.parse(body.replace(/^\uFEFF/, ""));
      } catch {
        const error = new Error(
          `Server mengirim respons non-JSON (HTTP ${response.status}). Periksa endpoint API.`,
        );
        error.status = response.status;
        throw error;
      }
    }
  } catch (error) {
    if (error?.status) throw error;
    throw new Error("Respons server tidak dapat dibaca.");
  }
  if (!response.ok) {
    const error = new Error(
      payload?.error || payload?.message || `Permintaan gagal (${response.status}).`,
    );
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

function getResponseData(payload) {
  if (payload?.success === false) {
    const error = new Error(payload.message || "Permintaan ditolak server.");
    error.payload = payload;
    throw error;
  }
  return payload && Object.prototype.hasOwnProperty.call(payload, "data")
    ? payload.data
    : payload;
}

function getLoginFailureMessage(error) {
  const payload = error?.payload || {};
  const code = String(payload.code || payload.error_code || "").toUpperCase();
  const invalidFields = Array.isArray(payload.invalid_fields)
    ? payload.invalid_fields.map((field) => String(field).toLowerCase())
    : [];
  const usernameWrong =
    payload.username_valid === false ||
    payload.valid_username === false ||
    invalidFields.includes("username") ||
    ["USERNAME_INVALID", "INVALID_USERNAME", "USERNAME_NOT_FOUND"].includes(code);
  const passwordWrong =
    payload.password_valid === false ||
    payload.valid_password === false ||
    invalidFields.includes("password") ||
    ["PASSWORD_INVALID", "INVALID_PASSWORD"].includes(code);

  if (usernameWrong && passwordWrong) return "username dan password salah";
  if (usernameWrong) return "username salah";
  if (passwordWrong) return "password salah";
  if (error?.status === 401 || code === "INVALID_CREDENTIALS") {
    return "username dan password salah";
  }
  if (
    error?.status >= 500 ||
    error instanceof TypeError ||
    /network request failed|failed to fetch|network error|timed out|timeout/i.test(
      error?.message || "",
    )
  ) {
    return "koneksi tidak terhubung ke server pastikan internet berjalan cepat";
  }
  return error?.message || "Gagal masuk. Periksa koneksi dan data login.";
}

function getSessionExpiryTime(value) {
  if (typeof value !== "string" || !value.trim()) return Number.NaN;
  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  return Date.parse(normalized);
}

function isSessionExpired(expiresAt) {
  const expiryTime = getSessionExpiryTime(expiresAt);
  return !Number.isFinite(expiryTime) || expiryTime <= Date.now();
}

function AppButton({ title, onPress, secondary, disabled, style }) {
  const { styles } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        secondary && styles.buttonSecondary,
        disabled && styles.buttonDisabled,
        style,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>
        {title}
      </Text>
    </Pressable>
  );
}

function SectionTitle({ title, action, onAction }) {
  const { styles } = useAppTheme();
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} accessibilityRole="button">
          <Text style={styles.linkText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function EmptyState({ title, detail }) {
  const { styles } = useAppTheme();
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{detail}</Text>
    </View>
  );
}

function ScheduleCard({ item }) {
  const { styles } = useAppTheme();
  const time = [timeText(item.jam), timeText(item.jam_selesai)]
    .filter(Boolean)
    .join(" – ");
  return (
    <View style={styles.listCard}>
      <View style={styles.dateBadge}>
        <Text style={styles.dateBadgeMonth}>
          {String(item.tanggal || "").slice(5, 7) || "—"}
        </Text>
        <Text style={styles.dateBadgeDay}>
          {String(item.tanggal || "").slice(8, 10) || "—"}
        </Text>
      </View>
      <View style={styles.listCardContent}>
        <Text style={styles.cardTitle}>{item.nama_kegiatan || "Kegiatan Posyandu"}</Text>
        <Text style={styles.cardMeta}>
          {formatDate(item.tanggal)}
          {time ? ` · ${time}` : ""}
        </Text>
        {item.lokasi ? <Text style={styles.cardMeta}>⌖ {item.lokasi}</Text> : null}
        {item.keterangan ? (
          <Text style={styles.cardDescription}>{item.keterangan}</Text>
        ) : null}
      </View>
    </View>
  );
}

function ArticleCard({ item, onPress }) {
  const { styles } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={styles.articleCard}>
      <View style={styles.articleIcon}>
        <Text style={styles.articleIconText}>✦</Text>
      </View>
      <View style={styles.articleContent}>
        <Text style={styles.articleCategory}>
          {item.jenis_artikel || "INFORMASI KESEHATAN"}
        </Text>
        <Text style={styles.cardTitle}>{item.judul_artikel || "Artikel Posyandu"}</Text>
        <Text numberOfLines={3} style={styles.cardDescription}>
          {item.keterangan_artikel || item.isi_artikel || "Ketuk untuk membaca artikel."}
        </Text>
        <Text style={styles.linkText}>Baca selengkapnya →</Text>
      </View>
    </Pressable>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeRoot />
    </SafeAreaProvider>
  );
}

function ThemeRoot() {
  const [darkMode, setDarkMode] = useState(false);
  const [themeReady, setThemeReady] = useState(false);
  const colors = darkMode ? DARK_COLORS : LIGHT_COLORS;
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((savedTheme) => {
        if (active) setDarkMode(savedTheme === "dark");
      })
      .catch((error) => {
        console.error("Gagal membaca tema PosBunda", error);
      })
      .finally(() => {
        if (active) setThemeReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!themeReady) return;
    AsyncStorage.setItem(THEME_STORAGE_KEY, darkMode ? "dark" : "light").catch(
      (error) => {
        console.error("Gagal menyimpan tema PosBunda", error);
      },
    );
  }, [darkMode, themeReady]);

  const theme = useMemo(() => ({ colors, styles }), [colors, styles]);
  return (
    <ThemeContext.Provider value={theme}>
      <PosBundaApp darkMode={darkMode} setDarkMode={setDarkMode} />
    </ThemeContext.Provider>
  );
}

function PosBundaApp({ darkMode, setDarkMode }) {
  const { colors: COLORS, styles } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState("home");
  const partnerMarqueeX = useRef(new Animated.Value(0)).current;
  const startupPulse = useRef(new Animated.Value(0.35)).current;
  const [apiBase, setApiBase] = useState(DEFAULT_API_BASE_URL);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [schedule, setSchedule] = useState([]);
  const [articles, setArticles] = useState([]);
  const [records, setRecords] = useState(EMPTY_RECORDS);
  const [resourceSchemas, setResourceSchemas] = useState({});
  const [schemaErrors, setSchemaErrors] = useState({});
  const [outbox, setOutbox] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const [sessionStorageReady, setSessionStorageReady] = useState(false);
  const [sessionVerified, setSessionVerified] = useState(false);
  const [hasSessionToken, setHasSessionToken] = useState(false);
  const [online, setOnline] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [storageError, setStorageError] = useState("");
  const [loginVisible, setLoginVisible] = useState(false);
  const [loginRole, setLoginRole] = useState("admin");
  const [loginReturnTab, setLoginReturnTab] = useState("home");
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [crudNik, setCrudNik] = useState("");
  const [crudNikResults, setCrudNikResults] = useState(null);
  const [crudNikError, setCrudNikError] = useState("");
  const [crudNikLoading, setCrudNikLoading] = useState(false);
  const [recordType, setRecordType] = useState("balita");
  const [balitaStatusFilter, setBalitaStatusFilter] = useState("semua");
  const [recordFilters, setRecordFilters] = useState({});
  const [openRecordFilter, setOpenRecordFilter] = useState(null);
  const [posStaff, setPosStaff] = useState([]);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [spreadsheetLoading, setSpreadsheetLoading] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [formError, setFormError] = useState("");
  const [parentLoading, setParentLoading] = useState(false);
  const [parentLoadError, setParentLoadError] = useState("");
  const [datePickerField, setDatePickerField] = useState(null);
  const [datePickerDraft, setDatePickerDraft] = useState(null);
  const [childDropdownField, setChildDropdownField] = useState(null);
  const [childSearch, setChildSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [nik, setNik] = useState("");
  const [kmsResult, setKmsResult] = useState(null);
  const [kmsLoading, setKmsLoading] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const recordsRef = useRef(records);
  const outboxRef = useRef(outbox);
  const syncInProgress = useRef(false);
  const sessionTokenRef = useRef(null);
  const sessionExpiresAtRef = useRef(null);
  const isAuthenticated = Boolean(currentUser && sessionVerified);
  const petugasPosMap = useMemo(
    () =>
      new Map(
        posStaff
          .filter((staff) => staff.pos_tugas)
          .map((staff) => [
            String(staff.id),
            String(staff.pos_tugas).trim().replace(/\s+/g, " "),
          ]),
      ),
    [posStaff],
  );
  const posOptions = useMemo(() => {
    const options = new Map();
    petugasPosMap.forEach((label) => {
      const key = normalizeRecordFilterText(label);
      if (key && !options.has(key)) options.set(key, label);
    });
    return Array.from(options.values()).sort((left, right) =>
      left.localeCompare(right, "id", { numeric: true, sensitivity: "base" }),
    );
  }, [petugasPosMap]);

  const openLogin = (returnTab = "home") => {
    setLoginReturnTab(returnTab);
    setLoginError("");
    setLoginVisible(true);
  };

  useEffect(() => {
    if (tab !== "home" || isAuthenticated) return undefined;
    partnerMarqueeX.setValue(0);
    const marquee = Animated.loop(
      Animated.timing(partnerMarqueeX, {
        toValue: -720,
        duration: 26000,
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    marquee.start();
    return () => marquee.stop();
  }, [isAuthenticated, partnerMarqueeX, tab]);

  useEffect(() => {
    if (hydrated && sessionStorageReady) return undefined;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(startupPulse, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(startupPulse, {
          toValue: 0.35,
          duration: 650,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [hydrated, sessionStorageReady, startupPulse]);

  const clearStoredSession = useCallback(async () => {
    sessionTokenRef.current = null;
    sessionExpiresAtRef.current = null;
    setHasSessionToken(false);
    setSessionVerified(false);
    setCurrentUser(null);
    setTab("home");
    try {
      await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
    } catch (error) {
      console.error("Gagal menghapus sesi PosBunda dari perangkat", error);
      setStorageError("Sesi lokal tidak dapat dihapus dari penyimpanan aman.");
    }
    setLoginPassword("");
  }, []);

  const apiUrl = useCallback(
    (path) => `${apiBase.replace(/\/+$/, "")}${path}`,
    [apiBase],
  );

  const replaceRecords = useCallback((update) => {
    const next =
      typeof update === "function" ? update(recordsRef.current) : update;
    recordsRef.current = next;
    setRecords(next);
    return next;
  }, []);

  const replaceOutbox = useCallback((update) => {
    const next =
      typeof update === "function" ? update(outboxRef.current) : update;
    outboxRef.current = next;
    setOutbox(next);
    return next;
  }, []);

  const upcomingSchedule = useMemo(() => {
    const today = localDateKey();
    return [...schedule]
      .filter((item) => item.tanggal && String(item.tanggal).slice(0, 10) >= today)
      .sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)));
  }, [schedule]);

  const loadDashboardSummary = useCallback(async () => {
    if (!apiBase || !online || !currentUser || !sessionVerified) return;
    const tables = ["balita", "pertumbuhan", "pengaturan_stunting"];
    const results = await Promise.allSettled(
      tables.map((table) =>
        getJson(apiUrl(`/api/${getApiTable(table)}`), {
          headers: sessionTokenRef.current
            ? { Authorization: `Bearer ${sessionTokenRef.current}` }
            : {},
        }),
      ),
    );
    const next = { ...recordsRef.current };
    const errors = [];
    results.forEach((result, index) => {
      const table = tables[index];
      if (result.status !== "fulfilled") {
        if (result.reason?.status === 401) clearStoredSession();
        errors.push(result.reason?.message || `Gagal memuat data ${table}.`);
        return;
      }
      try {
        const rows = getResponseData(result.value);
        if (!Array.isArray(rows)) {
          throw new Error(`Format data ${table} dari server tidak sesuai.`);
        }
        next[table] = decodeServerRows(table, rows, next);
      } catch (error) {
        errors.push(error.message || `Gagal memuat data ${table}.`);
      }
    });
    replaceRecords(next);
    if (errors.length) setSyncError(errors.join(" "));
  }, [
    apiBase,
    apiUrl,
    clearStoredSession,
    currentUser,
    online,
    replaceRecords,
    sessionVerified,
  ]);

  const loadContent = useCallback(async () => {
    if (!apiBase || !online || !["home", "schedule", "articles"].includes(tab)) {
      if (!online) setLoadError("");
      return;
    }

    setLoading(true);
    setLoadError("");
    const resources =
      tab === "home"
        ? ["jadwal", "artikel", "pengaturan", "setting_halaman_depan"]
        : [tab === "articles" ? "artikel" : "jadwal"];
    const results = await Promise.allSettled(
      resources.map((resource) =>
        getJson(apiUrl(`/api/${getApiTable(resource)}`), {
          headers: sessionTokenRef.current
            ? { Authorization: `Bearer ${sessionTokenRef.current}` }
            : {},
        }),
      ),
    );
    const errors = [];
    const nextRecords = { ...recordsRef.current };
    results.forEach((result, index) => {
      const resource = resources[index];
      if (result.status !== "fulfilled") {
        errors.push(
          result.reason?.message || `Gagal memuat data ${resource}.`,
        );
        return;
      }
      try {
        const rows = getResponseData(result.value);
        if (!Array.isArray(rows)) {
          throw new Error(`Format data ${resource} tidak sesuai.`);
        }
        if (resource === "artikel") setArticles(rows);
        else if (resource === "jadwal") setSchedule(rows);
        else {
          nextRecords[resource] = decodeServerRows(
            resource,
            rows,
            nextRecords,
          );
        }
      } catch (error) {
        errors.push(error?.message || `Gagal memuat data ${resource}.`);
      }
    });
    if (
      resources.includes("setting_halaman_depan") ||
      resources.includes("pengaturan")
    ) {
      replaceRecords(nextRecords);
    }
    setLoadError(errors.join(" "));
    setLoading(false);
  }, [apiBase, apiUrl, online, replaceRecords, tab]);

  const loadProtectedRecords = useCallback(async () => {
    if (!apiBase || !online || !currentUser || !sessionVerified) return;
    const config =
      resourceSchemas[recordType] ||
      RECORD_TYPES.find((item) => item.key === recordType);
    const needsBalita = config?.fields.some((field) => field.type === "child");
    const tables =
      recordType === "balita"
        ? ["balita", "pertumbuhan", "pengaturan_stunting"]
        : needsBalita
          ? ["balita", recordType]
          : [recordType];
    const results = await Promise.allSettled(
      tables.map((table) =>
        getJson(apiUrl(`/api/${getApiTable(table)}`), {
          headers: sessionTokenRef.current
            ? { Authorization: `Bearer ${sessionTokenRef.current}` }
            : {},
        }),
      ),
    );
    const failed = [];
    const next = { ...recordsRef.current };

    results.forEach((result, index) => {
      const table = tables[index];
      if (result.status !== "fulfilled") {
        if (result.reason?.status === 401) clearStoredSession();
        failed.push(result.reason?.message || `Gagal memuat data ${table}.`);
        return;
      }
      let rows;
      try {
        rows = getResponseData(result.value);
      } catch (error) {
        failed.push(error.message || `Gagal memuat data ${table}.`);
        return;
      }
      if (!Array.isArray(rows)) {
        failed.push(`Format data ${table} dari server tidak sesuai.`);
        return;
      }
      next[table] = decodeServerRows(table, rows, next);
    });

    replaceRecords(next);
    if (failed.length) setSyncError(failed.join(" "));
  }, [
    apiBase,
    apiUrl,
    clearStoredSession,
    currentUser,
    online,
    recordType,
    replaceRecords,
    resourceSchemas,
    sessionVerified,
  ]);

  const loadAllProtectedRecords = useCallback(async () => {
    if (!apiBase || !online || !currentUser || !sessionVerified) return;
    const resources = HEALTH_RESOURCES.map((resource) => resource.key).filter(
      (resource) =>
        (currentUser.role !== "petugas_posyandu" &&
          currentUser.role !== "petugas") ||
        resource === "pengaturan_stunting" ||
        !PETUGAS_RESTRICTED_RESOURCES.has(resource),
    );
    const results = await Promise.allSettled(
      resources.map((resource) =>
        getJson(apiUrl(`/api/${getApiTable(resource)}`), {
          headers: sessionTokenRef.current
            ? { Authorization: `Bearer ${sessionTokenRef.current}` }
            : {},
        }),
      ),
    );
    const next = { ...recordsRef.current };
    const failed = [];
    let sessionExpired = false;
    results.forEach((result, index) => {
      const resource = resources[index];
      if (result.status !== "fulfilled") {
        if (result.reason?.status === 401) sessionExpired = true;
        failed.push(
          `${resource}: ${result.reason?.message || "gagal dibaca dari server."}`,
        );
        return;
      }
      try {
        const rows = getResponseData(result.value);
        if (!Array.isArray(rows)) {
          throw new Error(`Format data ${resource} dari server tidak sesuai.`);
        }
        next[resource] = decodeServerRows(resource, rows, next);
      } catch (error) {
        failed.push(`${resource}: ${error?.message || "format data tidak sesuai."}`);
      }
    });
    replaceRecords(next);
    setSyncError(failed.join(" "));
    if (sessionExpired) await clearStoredSession();
  }, [
    apiBase,
    apiUrl,
    clearStoredSession,
    currentUser,
    online,
    replaceRecords,
    sessionVerified,
  ]);

  const loadResourceSchema = useCallback(
    async (resource) => {
      const cachedSchema = resourceSchemas[resource];
      const staticSchema = RECORD_TYPES.find((item) => item.key === resource);
      if (!online || !currentUser || !sessionVerified) {
        if (cachedSchema) return cachedSchema;
        if (staticSchema) return staticSchema;
        const row = (recordsRef.current[resource] || []).find(
          (item) => item._syncState !== "pending_delete",
        );
        const inferredSchema = row ? inferResourceSchema(resource, row) : null;
        if (inferredSchema) return inferredSchema;
        throw new Error(
          `Skema formulir ${resource} belum tersimpan. Sambungkan internet dan masuk untuk memuatnya.`,
        );
      }

      try {
        const response = await getJson(
          apiUrl(`/api/${getApiTable(resource)}?schema=1`),
          {
            headers: sessionTokenRef.current
              ? { Authorization: `Bearer ${sessionTokenRef.current}` }
              : {},
          },
        );
        const schema = normalizeResourceSchema(
          resource,
          getResponseData(response),
        );
        setResourceSchemas((current) => ({ ...current, [resource]: schema }));
        setSchemaErrors((current) => ({ ...current, [resource]: "" }));
        return schema;
      } catch (error) {
        if (error?.status === 401) await clearStoredSession();
        if (cachedSchema) return cachedSchema;
        if (staticSchema) return staticSchema;
        const row = (recordsRef.current[resource] || []).find(
          (item) => item._syncState !== "pending_delete",
        );
        const inferredSchema = row ? inferResourceSchema(resource, row) : null;
        if (inferredSchema) return inferredSchema;
        const message =
          error?.message ||
          `Gagal memuat metadata kolom ${resource} dari server.`;
        setSchemaErrors((current) => ({ ...current, [resource]: message }));
        throw error;
      }
    },
    [
      apiUrl,
      clearStoredSession,
      currentUser,
      online,
      resourceSchemas,
      sessionVerified,
    ],
  );

  const syncQueue = useCallback(async () => {
    if (
      !online ||
      !apiBase ||
      !currentUser ||
      !sessionVerified ||
      syncInProgress.current ||
      outboxRef.current.length === 0
    ) {
      return;
    }

    syncInProgress.current = true;
    setSyncing(true);
    setSyncError("");
    try {
      while (outboxRef.current.length > 0) {
        const operation = outboxRef.current[0];
        try {
          const method = operation.action === "delete" ? "DELETE" : "POST";
          let url = apiUrl(`/api/${getApiTable(operation.table)}`);
          let body;

          if (method === "DELETE") {
            if (!operation.serverId) {
              replaceOutbox((queue) => queue.filter((item) => item.opId !== operation.opId));
              continue;
            }
            url += `?id=${encodeURIComponent(operation.serverId)}`;
          } else {
            const row = (recordsRef.current[operation.table] || []).find(
              (item) => item._localId === operation.localId,
            );
            if (!row) {
              replaceOutbox((queue) => queue.filter((item) => item.opId !== operation.opId));
              continue;
            }
            if (operation.action === "update" && !operation.serverId) {
              throw new Error("ID data server tidak tersedia untuk perubahan.");
            }
            body = JSON.stringify(
              makeServerPayload(
                operation.table,
                row,
                recordsRef.current,
                currentUser,
                resourceSchemas[operation.table] ||
                  RECORD_TYPES.find((item) => item.key === operation.table),
                operation.action === "update" ? operation.serverId : null,
              ),
            );
          }

          const response = await fetch(url, {
            method,
            headers: {
              ...(method === "POST"
                ? { "Content-Type": "application/json" }
                : {}),
              ...(sessionTokenRef.current
                ? { Authorization: `Bearer ${sessionTokenRef.current}` }
                : {}),
            },
            body,
          });
          let result = {};
          let responseText = "";
          try {
            responseText = response.status === 204 ? "" : await response.text();
            if (responseText.trim()) result = JSON.parse(responseText);
          } catch {
            if (response.ok) {
              throw new Error("Server mengirim respons non-JSON saat menyimpan data.");
            }
          }
          if (!response.ok) {
            if (response.status === 401) {
              await clearStoredSession();
              throw new Error("Sesi berakhir. Masuk kembali untuk menyinkronkan data.");
            }
            throw new Error(
              result?.error ||
                result?.message ||
                (response.status === 404
                  ? `Endpoint atau tabel ${operation.table} tidak tersedia di backend (HTTP 404).`
                  : "") ||
                `Sinkronisasi gagal (${response.status}).`,
            );
          }
          const responseData = getResponseData(result);

          let serverId = operation.serverId;
          if (operation.action === "create") {
            serverId = Number(responseData?.id);
            if (!Number.isSafeInteger(serverId) || serverId < 1) {
              throw new Error("Server tidak mengembalikan ID data yang baru dibuat.");
            }
          }

          if (operation.action !== "delete") {
            replaceRecords((current) => ({
              ...current,
              [operation.table]: current[operation.table].map((row) =>
                row._localId === operation.localId
                  ? {
                      ...row,
                      id: serverId,
                      _serverId: serverId,
                      _syncState: "synced",
                    }
                  : row,
              ),
            }));
          } else {
            replaceRecords((current) => ({
              ...current,
              [operation.table]: current[operation.table].filter(
                (row) => row._localId !== operation.localId,
              ),
            }));
          }
          replaceOutbox((queue) => queue.filter((item) => item.opId !== operation.opId));
        } catch (error) {
          const message = error?.message || "Sinkronisasi gagal.";
          replaceOutbox((queue) =>
            queue.map((item) =>
              item.opId === operation.opId ? { ...item, error: message } : item,
            ),
          );
          setSyncError(message);
          break;
        }
      }
    } finally {
      syncInProgress.current = false;
      setSyncing(false);
    }
  }, [
    apiBase,
    apiUrl,
    clearStoredSession,
    currentUser,
    online,
    replaceOutbox,
    replaceRecords,
    resourceSchemas,
    sessionVerified,
  ]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!active) return;
        if (stored) {
          const saved = JSON.parse(stored);
          setApiBase(saved.apiBase || DEFAULT_API_BASE_URL);
          setSchedule(Array.isArray(saved.schedule) ? saved.schedule : []);
          setArticles(Array.isArray(saved.articles) ? saved.articles : []);
          const savedRecords = { ...EMPTY_RECORDS, ...(saved.records || {}) };
          recordsRef.current = savedRecords;
          setRecords(savedRecords);
          const savedSchemas = Object.fromEntries(
            Object.entries(saved.resourceSchemas || {}).map(
              ([resource, schema]) => [
                resource,
                normalizeResourceSchema(resource, schema),
              ],
            ),
          );
          setResourceSchemas(savedSchemas);
          const savedOutbox = Array.isArray(saved.outbox) ? saved.outbox : [];
          outboxRef.current = savedOutbox;
          setOutbox(savedOutbox);
          setCurrentUser((currentUser) => currentUser || saved.currentUser || null);
        }
      })
      .catch((error) => {
        console.error("Gagal membaca data offline PosBunda", error);
        setStorageError("Data lokal tidak dapat dibaca. Periksa ruang penyimpanan perangkat.");
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        apiBase,
        schedule,
        articles,
        resourceSchemas,
        records,
        outbox,
        currentUser,
      }),
    ).catch((error) => {
      console.error("Gagal menyimpan data offline PosBunda", error);
      setStorageError("Penyimpanan lokal gagal. Pastikan ruang perangkat masih tersedia.");
    });
  }, [
    apiBase,
    articles,
    currentUser,
    hydrated,
    outbox,
    records,
    resourceSchemas,
    schedule,
  ]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(SESSION_STORAGE_KEY)
      .then(async (storedSession) => {
        if (!active) return;
        if (!storedSession) return;
        try {
          const session = JSON.parse(storedSession);
          if (
            typeof session?.token === "string" &&
            session.token &&
            typeof session?.expiresAt === "string" &&
            !isSessionExpired(session.expiresAt)
          ) {
            sessionTokenRef.current = session.token;
            sessionExpiresAtRef.current = session.expiresAt;
            if (
              session.user &&
              typeof session.user === "object" &&
              !Array.isArray(session.user)
            ) {
              setCurrentUser(session.user);
            }
          } else {
            await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
          }
        } catch (error) {
          if (error instanceof SyntaxError) {
            await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
          } else {
            throw error;
          }
        }
        setHasSessionToken(Boolean(sessionTokenRef.current));
      })
      .catch((error) => {
        console.error("Gagal membaca sesi aman PosBunda", error);
        if (active) {
          setStorageError("Sesi aman tidak dapat dibaca. Masuk kembali diperlukan.");
        }
      })
      .finally(() => {
        if (active) setSessionStorageReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || !sessionStorageReady) return;
    if (
      !sessionTokenRef.current ||
      isSessionExpired(sessionExpiresAtRef.current)
    ) {
      if (sessionTokenRef.current) clearStoredSession();
      setSessionVerified(false);
      setCurrentUser(null);
      return;
    }
    setHasSessionToken(true);
    setSessionVerified(true);
    setLoginVisible(false);
  }, [clearStoredSession, hydrated, sessionStorageReady]);

  useEffect(() => {
    if (!hasSessionToken || !sessionTokenRef.current) return undefined;
    const remaining =
      getSessionExpiryTime(sessionExpiresAtRef.current) - Date.now();
    if (!Number.isFinite(remaining) || remaining <= 0) {
      clearStoredSession();
      return undefined;
    }
    const timeout = setTimeout(() => {
      clearStoredSession();
    }, remaining);
    return () => clearTimeout(timeout);
  }, [clearStoredSession, hasSessionToken]);

  useEffect(() => {
    if (!currentUser || !online || !sessionVerified) return;
    let active = true;
    const refreshAndSync = async () => {
      await syncQueue();
      if (active && tab === "records") await loadProtectedRecords();
      if (active && tab === "records") {
        try {
          await loadResourceSchema(recordType);
        } catch (error) {
          console.error(`Gagal memuat metadata ${recordType}`, error);
        }
      }
    };
    refreshAndSync();
    return () => {
      active = false;
    };
  }, [
    currentUser,
    loadProtectedRecords,
    loadResourceSchema,
    online,
    recordType,
    sessionVerified,
    syncQueue,
    tab,
  ]);

  useEffect(() => {
    if (!currentUser || !online || !sessionVerified) return;
    loadAllProtectedRecords();
  }, [currentUser, loadAllProtectedRecords, online, sessionVerified]);

  useEffect(() => {
    if (!currentUser || !online || !sessionVerified) {
      setPosStaff([]);
      return undefined;
    }

    let active = true;
    const loadPosStaff = async () => {
      try {
        const response = await getJson(apiUrl("/api/petugas"), {
          cache: "no-store",
          headers: sessionTokenRef.current
            ? { Authorization: `Bearer ${sessionTokenRef.current}` }
            : {},
        });
        const rows = getResponseData(response);
        if (!Array.isArray(rows)) {
          throw new Error("Format data POS dari server tidak sesuai.");
        }
        if (active) setPosStaff(rows);
      } catch (error) {
        if (error?.status === 401) await clearStoredSession();
        if (active) {
          console.error("Gagal memuat pilihan POS untuk filter CRUD", error);
          setSyncError(
            error?.message || "Data POS tidak dapat dibaca dari server.",
          );
        }
      }
    };

    loadPosStaff();
    return () => {
      active = false;
    };
  }, [apiUrl, clearStoredSession, currentUser, online, sessionVerified]);

  useEffect(() => {
    if (tab === "home" && currentUser && online && sessionVerified) {
      loadDashboardSummary();
    }
  }, [currentUser, loadDashboardSummary, online, sessionVerified, tab]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (
        state === "active" &&
        sessionTokenRef.current &&
        isSessionExpired(sessionExpiresAtRef.current)
      ) {
        clearStoredSession();
      }
    });
    return () => subscription.remove();
  }, [clearStoredSession]);

  const submitLogin = async () => {
    if (!online) {
      setLoginError(
        "tidak ada internet, nyalakan internet data atau wifi internet yang tersedia",
      );
      return;
    }
    if (!apiBase) {
      setLoginError(
        "koneksi tidak terhubung ke server pastikan internet berjalan cepat",
      );
      return;
    }
    if (!loginUsername.trim() || !loginPassword) {
      setLoginError("Masukkan username dan password.");
      return;
    }

    setLoginLoading(true);
    setLoginError("");
    const loginStartedAt = Date.now();
    const loginBody = JSON.stringify({
      username: loginUsername.trim(),
      password: loginPassword,
    });
    try {
      const loginEndpoint =
        loginRole === "petugas" ? "/api/login-petugas" : "/api/login";
      let response;
      try {
        response = await getJson(apiUrl(loginEndpoint), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Client-Platform": "mobile",
          },
          body: loginBody,
        });
      } catch (error) {
        if (
          loginRole !== "petugas" ||
          ![404, 405].includes(error?.status)
        ) {
          throw error;
        }
        response = await getJson(apiUrl("/api/login"), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Client-Platform": "mobile",
          },
          body: loginBody,
        });
      }
      const result = getResponseData(response);
      if (result?.success === false) {
        throw new Error(result?.message || result?.error || "Login ditolak server.");
      }
      const user =
        result?.user ||
        result?.petugas ||
        result?.account ||
        (result?.id ? result : null);
      if (!user || typeof user !== "object") {
        throw new Error("Respons login tidak memuat data pengguna yang valid.");
      }
      const returnedRole = String(user.role || "").toLowerCase();
      const normalizedUser = {
        ...user,
        role:
          ["petugas", "staff", "kader"].includes(returnedRole)
            ? "petugas_posyandu"
            : user.role ||
              (loginRole === "petugas" ? "petugas_posyandu" : "admin"),
      };

      const token = result.token || result.access_token;
      const expiryValue =
        result.expires_at || result.token_expires_at || result.expiry;
      const serverExpiryTime =
        getSessionExpiryTime(expiryValue) ||
        (Number.isFinite(Number(result.expires_in)) && Number(result.expires_in) > 0
          ? loginStartedAt + Number(result.expires_in) * 1000
          : Number.NaN);
      const effectiveExpiryTime = Number.isFinite(serverExpiryTime)
        ? Math.min(serverExpiryTime, loginStartedAt + SESSION_MAX_AGE_MS)
        : Number.NaN;
      const expiresAt = Number.isFinite(effectiveExpiryTime)
        ? new Date(effectiveExpiryTime).toISOString()
        : null;
      const hasUsableSession =
        typeof token === "string" &&
        Boolean(token) &&
        Number.isFinite(effectiveExpiryTime) &&
        !isSessionExpired(new Date(effectiveExpiryTime).toISOString()) &&
        typeof expiresAt === "string" &&
        !isSessionExpired(expiresAt);
      if (hasUsableSession) {
        await SecureStore.setItemAsync(
          SESSION_STORAGE_KEY,
          JSON.stringify({
            token,
            expiresAt,
            user: normalizedUser,
          }),
        );
        sessionTokenRef.current = token;
        sessionExpiresAtRef.current = expiresAt;
      } else {
        sessionTokenRef.current = null;
        sessionExpiresAtRef.current = null;
        await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
      }
      setHasSessionToken(Boolean(hasUsableSession));
      setCurrentUser(normalizedUser);
      setSessionVerified(true);
      setLoginPassword("");
      setLoginVisible(false);
      setTab(loginReturnTab);
    } catch (error) {
      setLoginError(getLoginFailureMessage(error));
    } finally {
      setLoginLoading(false);
    }
  };

  const logout = async () => {
    if (sessionTokenRef.current && !online) {
      Alert.alert("Perlu internet", "Hubungkan internet untuk mengakhiri sesi.");
      return;
    }
    if (outboxRef.current.length > 0) {
      Alert.alert(
        "Perubahan belum tersinkron",
        "Sinkronkan perubahan yang tertunda sebelum keluar dari akun.",
      );
      return;
    }
    if (sessionTokenRef.current && online && apiBase) {
      try {
        const result = await getJson(apiUrl("/api/auth/session"), {
          method: "DELETE",
          headers: sessionTokenRef.current
            ? { Authorization: `Bearer ${sessionTokenRef.current}` }
            : {},
        });
        getResponseData(result);
      } catch (error) {
        if (error?.status === 401) {
          await clearStoredSession();
          openLogin("adminMenu");
          return;
        }
        console.error("Gagal mengakhiri sesi PosBunda", error);
        Alert.alert(
          "Gagal keluar",
          "Sesi server belum dapat diakhiri. Periksa koneksi lalu coba lagi.",
        );
        return;
      }
    }
    await clearStoredSession();
    setLoginVisible(false);
    setTab("home");
  };

  const getRecordConfig = (resource) =>
    resourceSchemas[resource] ||
    RECORD_TYPES.find((item) => item.key === resource) ||
    null;

  const getRecordFilterOptions = (resource, filter) => {
    if (filter.options) return filter.options;
    const rowValues = (records[resource] || []).map((row) =>
      getRecordFilterFieldValue(row, filter.key, petugasPosMap),
    );
    const options = new Map();
    [...(filter.key === "pos" ? posOptions : []), ...rowValues].forEach(
      (value) => {
        const label = String(value ?? "").trim().replace(/\s+/g, " ");
        const key = normalizeRecordFilterText(label);
        if (key && !options.has(key)) options.set(key, label);
      },
    );
    return Array.from(options.values()).sort((left, right) =>
      left.localeCompare(right, "id", { numeric: true, sensitivity: "base" }),
    );
  };

  const getFilteredRecordRows = (
    resource,
    rows,
    recordData = recordsRef.current,
  ) => {
    return filterRecordRows(resource, rows, {
      selectedFilters: recordFilters[resource] || {},
      balitaStatusFilter,
      recordData,
      petugasPosMap,
    });
  };

  const loadParentRecords = async () => {
    if (!apiBase || !online || !sessionVerified) return;
    setParentLoading(true);
    setParentLoadError("");
    try {
      const response = await getJson(
        apiUrl(`/api/${getApiTable("orang_tua")}`),
        {
          headers: sessionTokenRef.current
            ? { Authorization: `Bearer ${sessionTokenRef.current}` }
            : {},
        },
      );
      const rows = getResponseData(response);
      if (!Array.isArray(rows)) {
        throw new Error("Format data orang tua dari server tidak sesuai.");
      }
      replaceRecords((current) => ({
        ...current,
        orang_tua: decodeServerRows("orang_tua", rows, current),
      }));
      setParentLoadError("");
    } catch (error) {
      if (error?.status === 401) clearStoredSession();
      const message = error?.message || "Gagal memuat data orang tua dari server.";
      setParentLoadError(message);
      throw error;
    } finally {
      setParentLoading(false);
    }
  };

  const selectHealthResource = (resource) => {
    if (CRUD_HIDDEN_RESOURCES.has(resource)) return;
    setRecordType(resource);
    if (resource !== "balita") setBalitaStatusFilter("semua");
    setTab("records");
  };

  const searchCrudNik = async () => {
    const cleanNik = crudNik.replace(/\D/g, "");
    if (!/^\d{16}$/.test(cleanNik)) {
      setCrudNikError("Masukkan NIK yang terdiri dari 16 angka.");
      setCrudNikResults(null);
      return;
    }

    setCrudNikLoading(true);
    setCrudNikError("");
    const localMatches = HEALTH_RESOURCES.filter(
      (resource) => !CRUD_HIDDEN_RESOURCES.has(resource.key),
    ).flatMap((resource) =>
      (recordsRef.current[resource.key] || [])
        .filter((row) =>
          Object.entries(row).some(
            ([key, value]) =>
              /nik/i.test(key) &&
              String(value || "").replace(/\D/g, "") === cleanNik,
          ),
        )
        .map((row) => ({ resource, row })),
    );

    try {
      let matches = localMatches;
      if (online && apiBase && sessionVerified) {
        const response = await getJson(
          apiUrl(`/api/balita?nik=${encodeURIComponent(cleanNik)}`),
          {
            headers: sessionTokenRef.current
              ? { Authorization: `Bearer ${sessionTokenRef.current}` }
              : {},
          },
        );
        const rows = getResponseData(response);
        if (!Array.isArray(rows)) {
          throw new Error("Format hasil pencarian NIK dari server tidak sesuai.");
        }
        const serverMatches = rows
          .filter(
            (row) =>
              String(row.nik || row.NIK || "").replace(/\D/g, "") === cleanNik,
          )
          .map((row) => ({
            resource: HEALTH_RESOURCES.find((item) => item.key === "balita"),
            row: {
              ...row,
              _localId: row._localId || `balita-${row.id || cleanNik}`,
              _serverId: row._serverId || row.id,
            },
          }));
        const knownIds = new Set(
          localMatches.map(({ row }) => String(row._serverId || row.id || row._localId)),
        );
        matches = [
          ...localMatches,
          ...serverMatches.filter(
            ({ row }) =>
              !knownIds.has(String(row._serverId || row.id || row._localId)),
          ),
        ];
      } else if (!online) {
        setCrudNikError(
          "Mode offline: hasil hanya mencakup data yang sudah tersimpan di perangkat.",
        );
      }
      setCrudNikResults(matches);
    } catch (error) {
      if (error?.status === 401) clearStoredSession();
      setCrudNikResults(localMatches);
      setCrudNikError(
        `Pencarian server gagal: ${error?.message || "coba lagi nanti."}${
          localMatches.length ? " Hasil lokal tetap ditampilkan." : ""
        }`,
      );
    } finally {
      setCrudNikLoading(false);
    }
  };

  const openRecordForm = async (row = null) => {
    const config = getRecordConfig(recordType);
    if (!config) {
      setSchemaErrors((current) => ({
        ...current,
        [recordType]: "Metadata formulir belum tersedia. Sambungkan internet dan muat ulang.",
      }));
      return;
    }
    const values = {};
    for (const field of config.fields) {
      const key = field.key || field.name;
      if (field.type === "child") {
        values[key] =
          row?._balitaLocalId ||
          getChildByReference(recordsRef.current, [
            row?.[key],
            row?.balitaId,
          ])?._localId ||
          "";
      } else {
        const value = row?.[key];
        values[key] =
          value == null
            ? ""
            : field.type === "date"
              ? String(value).slice(0, 10)
              : String(value);
      }
    }
    const birthDateField = config.fields.find(
      (field) => field.type === "date" && isBirthDateField(field),
    );
    const age = birthDateField ? getAgeLabel(values[birthDateField.key]) : "";
    config.fields
      .filter((field) => field.type === "age")
      .forEach((field) => {
        values[field.key] = age;
      });
    const childField = config.fields.find((field) => field.type === "child");
    const selectedChild = childField
      ? getChildByReference(recordsRef.current, values[childField.key])
      : null;
    setEditingRecord(row);
    setFormValues(values);
    setFormError("");
    setDatePickerField(null);
    setDatePickerDraft(null);
    setChildDropdownField(null);
    setChildSearch(selectedChild?.nama || "");
    setParentLoadError("");
    setFormVisible(true);
    if (
      config.fields.some((field) => isParentField(recordType, field)) &&
      online &&
      sessionVerified
    ) {
      try {
        await loadParentRecords();
      } catch (error) {
        setParentLoadError(
          error?.message || "Data orang tua tidak dapat dimuat dari server.",
        );
      }
    }
  };

  const saveRecord = () => {
    if (syncInProgress.current) {
      setFormError("Tunggu sinkronisasi selesai sebelum mengubah data.");
      return;
    }
    const config = getRecordConfig(recordType);
    if (!config) {
      setFormError("Metadata formulir belum tersedia.");
      return;
    }
    const missing = config.fields.find(
      (field) =>
        field.type !== "age" &&
        field.required &&
        !String(formValues[field.key || field.name] ?? "").trim(),
    );
    if (missing) {
      setFormError(`${missing.label} wajib diisi.`);
      return;
    }

    const values = {};
    for (const field of config.fields) {
      const key = field.key || field.name;
      const raw = String(formValues[key] ?? "").trim();
      if (field.type === "age") {
        const birthDateField = config.fields.find(
          (item) => item.type === "date" && isBirthDateField(item),
        );
        values[key] = birthDateField
          ? getAgeLabel(formValues[birthDateField.key]) || null
          : null;
      } else if (isParentField(recordType, field)) {
        const parent = findParentRecord(
          recordsRef.current.orang_tua || [],
          field,
          raw,
        );
        if (raw && !parent) {
          setFormError("Pilih orang tua dari daftar data orang tua.");
          return;
        }
        values[key] = parent ? getParentFieldValue(parent, field) : null;
      } else if (field.type === "child") {
        const child = getChildByReference(recordsRef.current, raw);
        if (!child) {
          setFormError("Pilih data balita yang tersedia di perangkat.");
          return;
        }
        values._balitaLocalId = child._localId;
        values[key] = child._serverId || child._localId;
        values.balitaId = child._serverId || child._localId;
      } else if (field.type === "number") {
        if (raw && !Number.isFinite(Number(raw.replace(",", ".")))) {
          setFormError(`${field.label} harus berupa angka.`);
          return;
        }
        values[key] = raw ? Number(raw.replace(",", ".")) : null;
      } else {
        if (field.type === "date" && raw && !isValidDateOnly(raw)) {
          setFormError(`Format ${field.label} harus YYYY-MM-DD.`);
          return;
        }
        const booleanSelect =
          field.type === "select" &&
          field.options.some((option) => {
            const value = typeof option === "string" ? option : option.value;
            return typeof value === "boolean";
          });
        values[key] = booleanSelect ? raw === "true" : raw || null;
      }
    }

    const row = {
      ...(editingRecord || {}),
      ...values,
      _localId: editingRecord?._localId || createLocalId(),
      _serverId: editingRecord?._serverId || null,
      _syncState: "pending",
    };
    const action = row._serverId ? "update" : "create";
    const previousOperation = outboxRef.current.find(
      (operation) => operation.localId === row._localId,
    );
    replaceRecords((current) => ({
      ...current,
      [recordType]: editingRecord
        ? current[recordType].map((item) =>
            item._localId === row._localId ? row : item,
          )
        : [row, ...current[recordType]],
    }));
    const nextOperation = {
      opId: previousOperation?.opId || createLocalId(),
      table: recordType,
      localId: row._localId,
      serverId: row._serverId,
      action,
      error: null,
    };
    replaceOutbox((queue) => {
      const position = queue.findIndex(
        (operation) => operation.localId === row._localId,
      );
      if (position < 0) return [...queue, nextOperation];
      return queue.map((operation, index) =>
        index === position ? nextOperation : operation,
      );
    });
    setFormVisible(false);
    if (online && apiBase) {
      if (currentUser) {
        syncQueue();
      } else {
        openLogin("adminMenu");
      }
    }
  };

  const requestDeleteRecord = (row) => {
    if (syncInProgress.current) {
      Alert.alert("Sedang menyinkronkan", "Coba hapus data setelah sinkronisasi selesai.");
      return;
    }
    if (recordType === "balita") {
      const hasRelatedData = ["pertumbuhan", "imunisasi"].some((table) =>
        (recordsRef.current[table] || []).some(
          (item) =>
            item._balitaLocalId === row._localId ||
            String(item.balitaId || "") === String(row._serverId || ""),
        ),
      );
      if (hasRelatedData) {
        Alert.alert(
          "Data balita masih digunakan",
          "Hapus atau ubah data pertumbuhan dan imunisasi terkait terlebih dahulu.",
        );
        return;
      }
    }

    Alert.alert("Hapus data?", "Data akan dihapus dari perangkat dan server saat tersambung.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => {
          if (syncInProgress.current) {
            Alert.alert("Sedang menyinkronkan", "Coba lagi setelah sinkronisasi selesai.");
            return;
          }
          const pendingCreate = outboxRef.current.some(
            (operation) =>
              operation.localId === row._localId && operation.action === "create",
          );
          replaceRecords((current) => ({
            ...current,
            [recordType]: pendingCreate
              ? current[recordType].filter((item) => item._localId !== row._localId)
              : current[recordType].map((item) =>
                  item._localId === row._localId
                      ? {
                          ...item,
                          _preDeleteState: item._syncState,
                          _syncState: "pending_delete",
                        }
                    : item,
                ),
          }));
          replaceOutbox((queue) => {
            const withoutRow = queue.filter(
              (operation) => operation.localId !== row._localId,
            );
            if (pendingCreate || !row._serverId) return withoutRow;
            return [
              ...withoutRow,
              {
                opId: createLocalId(),
                table: recordType,
                localId: row._localId,
                serverId: row._serverId,
                action: "delete",
                error: null,
              },
            ];
          });
          if (online && currentUser) syncQueue();
          else if (online && apiBase) openLogin("adminMenu");
        },
      },
    ]);
  };

  const undoDeleteRecord = (row) => {
    if (syncInProgress.current) {
      Alert.alert("Sedang menyinkronkan", "Coba lagi setelah sinkronisasi selesai.");
      return;
    }
    const restoredState = row._preDeleteState || "synced";
    replaceRecords((current) => ({
      ...current,
      [recordType]: current[recordType].map((item) => {
        if (item._localId !== row._localId) return item;
        const restored = { ...item, _syncState: restoredState };
        delete restored._preDeleteState;
        return restored;
      }),
    }));
    replaceOutbox((queue) => {
      const withoutDelete = queue.filter(
        (operation) =>
          !(operation.localId === row._localId && operation.action === "delete"),
      );
      if (restoredState !== "pending" || !row._serverId) return withoutDelete;
      return [
        ...withoutDelete,
        {
          opId: createLocalId(),
          table: recordType,
          localId: row._localId,
          serverId: row._serverId,
          action: "update",
          error: null,
        },
      ];
    });
  };

  const saveServerUrl = () => {
    const cleaned = urlDraft.trim().replace(/\/+$/, "");
    if (!/^https?:\/\/.+/i.test(cleaned)) {
      Alert.alert(
        "Alamat server belum benar",
        "Masukkan alamat server yang diawali https:// atau http://.",
      );
      return;
    }
    if (cleaned !== apiBase && hasSessionToken) {
      Alert.alert(
        "Keluar sebelum mengganti server",
        "Akhiri sesi pada server saat ini terlebih dahulu.",
      );
      return;
    }
    if (cleaned !== apiBase && outboxRef.current.length > 0) {
      Alert.alert(
        "Perubahan belum tersinkron",
        "Sinkronkan atau hapus antrean perubahan sebelum mengganti alamat server.",
      );
      return;
    }
    if (cleaned !== apiBase) {
      setSchedule([]);
      setArticles([]);
      setResourceSchemas({});
      setSchemaErrors({});
      replaceRecords(EMPTY_RECORDS);
      setCurrentUser(null);
      setSyncError("");
    }
    setApiBase(cleaned);
    setSettingsVisible(false);
    setTab("home");
  };

  const checkKms = async () => {
    if (!online) {
      Alert.alert(
        "KMS memerlukan internet",
        "Sambungkan internet untuk memeriksa status KMS dari server.",
      );
      return;
    }
    const cleanNik = nik.replace(/\D/g, "");
    if (!/^\d{16}$/.test(cleanNik)) {
      Alert.alert("NIK belum sesuai", "Masukkan NIK anak yang terdiri dari 16 angka.");
      return;
    }
    if (!apiBase) {
      Alert.alert("Server belum diatur", "Isi alamat server PosBunda terlebih dahulu.");
      setSettingsVisible(true);
      setUrlDraft(apiBase);
      return;
    }

    setKmsLoading(true);
    setKmsResult(null);
    try {
      const result = await getJson(
        `${apiUrl("/api/kms-online")}?nik=${encodeURIComponent(cleanNik)}`,
      );
      setKmsResult({ status: result.statusGizi || "Belum Ada Data" });
    } catch (error) {
      setKmsResult({ error: error.message || "KMS tidak dapat dimuat." });
    } finally {
      setKmsLoading(false);
    }
  };

  const openSettings = () => {
    setUrlDraft(apiBase);
    setSettingsVisible(true);
  };

  const callPosBunda = async (phone = POSBUNDA_PHONE) => {
    try {
      await Linking.openURL(`tel:${String(phone).replace(/\D/g, "")}`);
    } catch (error) {
      console.error("Gagal membuka aplikasi telepon", error);
      Alert.alert(
        "Telepon tidak tersedia",
        "Perangkat ini tidak dapat membuka aplikasi telepon.",
      );
    }
  };

  const exportRecordsPdf = async () => {
    const config = getRecordConfig(recordType);
    if (!config) {
      Alert.alert("PDF tidak tersedia", "Skema kolom data ini belum tersedia.");
      return;
    }

    const rows = (recordsRef.current[recordType] || []).filter(
      (row) => row._syncState !== "pending_delete",
    );
    const filteredRows = getFilteredRecordRows(
      recordType,
      rows,
      recordsRef.current,
    );
    if (!filteredRows.length) {
      Alert.alert("Tidak ada data", "Tidak ada data untuk filter cetak yang dipilih.");
      return;
    }

    const columns = getRecordExportColumns(
      config,
      filteredRows,
      recordsRef.current,
    );
    if (recordType === "balita") {
      columns.push({ key: "__nutritionStatus", label: "Status Gizi" });
    }

    const tableRows = filteredRows
      .map((row, index) => {
        const cells = columns
          .map(({ key, getValue }) => {
            const value =
              key === "__nutritionStatus"
                ? getChildNutritionStatusLabel(
                    getChildNutritionStatus(row, recordsRef.current),
                  )
                : getValue(row);
            return `<td>${escapeHtml(value || "-")}</td>`;
          })
          .join("");
        return `<tr><td>${index + 1}</td>${cells}</tr>`;
      })
      .join("");
    const headings = columns.map(({ label }) => `<th>${escapeHtml(label)}</th>`).join("");
    const printableColumnCount = columns.length + 1;
    const pageOrientation =
      printableColumnCount >= 6 ? "landscape" : "portrait";
    const tableFontSize =
      printableColumnCount >= 9
        ? "7pt"
        : printableColumnCount >= 7
          ? "8pt"
          : "9pt";
    const indexColumnWidth = columns.length ? 5 : 100;
    const dataColumnWidth = columns.length
      ? (100 - indexColumnWidth) / columns.length
      : 0;
    const columnWidths = [
      `<col style="width:${indexColumnWidth}%">`,
      ...columns.map(
        () => `<col style="width:${dataColumnWidth.toFixed(2)}%">`,
      ),
    ].join("");
    const selectedTableFilters = recordFilters[recordType] || {};
    const filterNotes = (RECORD_FILTER_DEFINITIONS[recordType] || [])
      .filter((filter) => selectedTableFilters[filter.key])
      .map(
        (filter) =>
          `${filter.label}: ${selectedTableFilters[filter.key]}`,
      );
    if (recordType === "balita" && balitaStatusFilter !== "semua") {
      filterNotes.push(
        `Status Gizi: ${getChildNutritionStatusLabel(balitaStatusFilter)}`,
      );
    }
    const filterLabel = filterNotes.length
      ? ` · Filter: ${filterNotes.join(", ")}`
      : "";
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
      @page{size:A4 ${pageOrientation};margin:10mm}
      *{box-sizing:border-box}
      body{font-family:Arial,sans-serif;color:#203d27;margin:0;padding:0;font-size:10pt}
      h1{font-size:16pt;margin:0 0 4px}p{font-size:9pt;color:#526156;margin:0 0 10px}
      table{border-collapse:collapse;width:100%;table-layout:fixed;margin:0}
      thead{display:table-header-group}
      tr{page-break-inside:avoid;page-break-after:auto}
      th,td{border:1px solid #cbd6cc;padding:4px 5px;text-align:left;vertical-align:top;font-size:${tableFontSize};overflow-wrap:anywhere;word-break:break-word}
      th{background:#e8f2e9;text-align:center}
      tr:nth-child(even){background:#f7faf7}
      body>p:last-child{margin-top:10px}
      </style></head><body>
      <h1>Laporan ${escapeHtml(config.label)}</h1>
      <p>Posyandu Nusa Indah · Dicetak ${escapeHtml(new Date().toLocaleDateString("id-ID"))}${escapeHtml(filterLabel)} · ${filteredRows.length} data</p>
      <table><colgroup>${columnWidths}</colgroup><thead><tr><th>No.</th>${headings}</tr></thead><tbody>${tableRows}</tbody></table>
      <p>Dokumen ini berisi data kesehatan pribadi. Simpan dan bagikan dengan hati-hati.</p>
      </body></html>`;

    setPdfLoading(true);
    try {
      const file = await Print.printToFileAsync({ html });
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error("Fitur berbagi file tidak tersedia pada perangkat ini.");
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: "application/pdf",
        dialogTitle: "Simpan atau cetak PDF PosBunda",
        UTI: "com.adobe.pdf",
      });
    } catch (error) {
      console.error("Gagal membuat PDF data PosBunda", error);
      Alert.alert("Gagal membuat PDF", error?.message || "Coba lagi beberapa saat.");
    } finally {
      setPdfLoading(false);
    }
  };

  const exportRecordsSpreadsheet = async () => {
    const config = getRecordConfig(recordType);
    if (!config) {
      Alert.alert("Export tidak tersedia", "Skema kolom data ini belum tersedia.");
      return;
    }

    const rows = (recordsRef.current[recordType] || []).filter(
      (row) => row._syncState !== "pending_delete",
    );
    const filteredRows = getFilteredRecordRows(
      recordType,
      rows,
      recordsRef.current,
    );
    if (!filteredRows.length) {
      Alert.alert("Tidak ada data", "Tidak ada data untuk filter export yang dipilih.");
      return;
    }

    const columns = getRecordExportColumns(
      config,
      filteredRows,
      recordsRef.current,
    );
    if (recordType === "balita") {
      columns.push({ key: "__nutritionStatus", label: "Status Gizi" });
    }
    const csvRows = [
      ["No.", ...columns.map(({ label }) => label)].map(escapeCsv).join(","),
      ...filteredRows.map((row, index) =>
        [
          index + 1,
          ...columns.map(({ key, getValue }) => {
            if (key === "__nutritionStatus") {
              return getChildNutritionStatusLabel(
                getChildNutritionStatus(row, recordsRef.current),
              );
            }
            const value = getValue(row);
            return value == null || value === "" ? "-" : value;
          }),
        ]
          .map(escapeCsv)
          .join(","),
      ),
    ];
    const csvContent = `\uFEFF${csvRows.join("\r\n")}`;
    const safeLabel = config.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const fileName = `posbunda-${safeLabel}-${Date.now()}.csv`;

    setSpreadsheetLoading(true);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error("Fitur berbagi file tidak tersedia pada perangkat ini.");
      }
      if (!FileSystem.cacheDirectory) {
        throw new Error("Penyimpanan sementara tidak tersedia pada perangkat ini.");
      }
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(fileUri, csvContent);
      await Sharing.shareAsync(fileUri, {
        mimeType: "text/csv",
        dialogTitle: "Ekspor data PosBunda",
        UTI: "public.comma-separated-values-text",
      });
    } catch (error) {
      console.error("Gagal mengekspor data PosBunda", error);
      Alert.alert(
        "Gagal mengekspor",
        error?.message || "Coba lagi beberapa saat.",
      );
    } finally {
      setSpreadsheetLoading(false);
    }
  };

  const renderDashboard = () => {
    const parents = new Set(
      records.balita
        .map(
          (child) =>
            child.nama_orang_tua ||
            child.namaOrangTua ||
            child.nama_ibu ||
            child.namaIbu,
        )
        .filter((name) => typeof name === "string" && name.trim())
        .map((name) => name.trim().toLowerCase()),
    );
    const nutritionCounts = {
      normal: 0,
      risiko: 0,
      stunting: 0,
    };
    records.balita.forEach((child) => {
      const status = getChildNutritionStatus(child, records);
      if (Object.prototype.hasOwnProperty.call(nutritionCounts, status)) {
        nutritionCounts[status] += 1;
      }
    });
    const metrics = [
      {
        label: "Total Balita",
        value: records.balita.length,
        icon: "◉",
        color: COLORS.cardGreen,
      },
      {
        label: "Data Orang Tua",
        value: parents.size,
        icon: "♧",
        color: COLORS.cardPurple,
      },
      {
        label: "Data Ibu",
        value: records.ibu.length,
        icon: "♡",
        color: COLORS.cardPink,
      },
      {
        label: "Imunisasi",
        value: records.imunisasi.length,
        icon: "✚",
        color: COLORS.cardTeal,
      },
      {
        label: "Pertumbuhan",
        value: records.pertumbuhan.length,
        icon: "↗",
        color: COLORS.cardOrange,
      },
    ];

    return (
      <>
        <View style={styles.dashboardWelcome}>
          <Text style={styles.eyebrow}>POSYANDU NUSA INDAH · DESA PEDAWANG</Text>
          <Text style={styles.dashboardTitle}>Dashboard</Text>
          <Text style={styles.dashboardSubtitle}>
            Halo, {currentUser?.nama_lengkap || currentUser?.username || "Kader"}.
            Ringkasan berikut berasal dari data yang tersimpan di perangkat.
          </Text>
        </View>
        {syncError ? <Text style={styles.errorText}>{syncError}</Text> : null}

        <View style={styles.dashboardMetrics}>
          {metrics.map((metric) => (
            <View
              key={metric.label}
              style={[styles.dashboardMetric, { backgroundColor: metric.color }]}
            >
              <Text style={styles.dashboardMetricIcon}>{metric.icon}</Text>
              <Text style={styles.dashboardMetricValue}>{metric.value}</Text>
              <Text style={styles.dashboardMetricLabel}>{metric.label}</Text>
            </View>
          ))}
        </View>

        <SectionTitle title="Kategori Status Gizi Balita" />
        <View style={styles.dashboardMetrics}>
          {[
            { key: "normal", label: "Normal", color: COLORS.cardGreen },
            { key: "risiko", label: "Risiko", color: COLORS.cardOrange },
            { key: "stunting", label: "Stunting", color: COLORS.cardPink },
          ].map((item) => (
            <Pressable
              key={item.key}
              onPress={() => {
                setRecordType("balita");
                setBalitaStatusFilter(item.key);
                setTab("records");
              }}
              style={[styles.dashboardMetric, { backgroundColor: item.color }]}
            >
              <Text style={styles.dashboardMetricValue}>
                {nutritionCounts[item.key]}
              </Text>
              <Text style={styles.dashboardMetricLabel}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        {outbox.length ? (
          <Pressable
            onPress={() => setTab("adminMenu")}
            style={styles.dashboardSyncNotice}
          >
            <Text style={styles.dashboardSyncTitle}>
              {outbox.length} perubahan menunggu sinkronisasi
            </Text>
            <Text style={styles.dashboardSyncText}>
              Buka Data Kesehatan untuk menyinkronkan sekarang.
            </Text>
          </Pressable>
        ) : null}

        <SectionTitle title="Layanan Posyandu" />
        <View style={styles.quickGrid}>
          <Pressable onPress={() => setTab("adminMenu")} style={styles.quickCard}>
            <Text style={styles.quickIcon}>▣</Text>
            <Text style={styles.quickTitle}>Data Kesehatan</Text>
            <Text style={styles.quickDetail}>Balita, ibu, imunisasi, dan pertumbuhan</Text>
          </Pressable>
          <Pressable onPress={() => setTab("schedule")} style={styles.quickCard}>
            <Text style={styles.quickIcon}>▦</Text>
            <Text style={styles.quickTitle}>Jadwal Posyandu</Text>
            <Text style={styles.quickDetail}>Lihat jadwal pelayanan terdekat</Text>
          </Pressable>
        </View>
        <View style={styles.quickGrid}>
          <Pressable onPress={() => setTab("kms")} style={styles.quickCard}>
            <Text style={styles.quickIcon}>♡</Text>
            <Text style={styles.quickTitle}>KMS Online</Text>
            <Text style={styles.quickDetail}>Periksa informasi pertumbuhan anak dengan memasukan NIK</Text>
          </Pressable>
          <Pressable onPress={() => setTab("articles")} style={styles.quickCard}>
            <Text style={[styles.quickIcon, styles.quickIconGold]}>✦</Text>
            <Text style={styles.quickTitle}>Artikel & Berita</Text>
            <Text style={styles.quickDetail}>Informasi Artikel dan berita kesehatan</Text>
          </Pressable>
        </View>

        <SectionTitle
          title="Jadwal terdekat"
          action="Semua jadwal"
          onAction={() => setTab("schedule")}
        />
        {upcomingSchedule.length ? (
          <ScheduleCard item={upcomingSchedule[0]} />
        ) : (
          <View style={styles.panel}>
            <Text style={styles.panelText}>
              Belum ada jadwal mendatang. Tarik layar ke bawah untuk memuat ulang.
            </Text>
          </View>
        )}
      </>
    );
  };

  const landingSettings = (records.setting_halaman_depan || []).filter(
    (row) => row._syncState !== "pending_delete",
  );
  const landingManagement = landingSettings.filter(
    (row) => row.tipe === "kepengurusan" && String(row.nama || "").trim(),
  );
  const emergencyContact = landingSettings.find(
    (row) => row.tipe === "kontak_darurat",
  );
  const contactSettings = records.pengaturan?.[0] || {};

  const renderHome = () => (
    <>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>POSYANDU NUSA INDAH · DESA PEDAWANG</Text>
        <Text style={styles.heroTitle}>
          Cegah Stunting,{"\n"}Sehat tumbuh,{"\n"}bahagia bersama.
        </Text>
        <Text style={styles.heroSubtitle}>
          Informasi layanan Posbunda dalam genggaman Telepon Pintar.
        </Text>
        <AppButton
          title="Lihat jadwal Posyandu"
          onPress={() => setTab("schedule")}
          secondary
          style={styles.heroButton}
        />
        <View style={styles.heroDecor} />
      </View>

      {!apiBase ? (
        <Pressable onPress={openSettings} style={styles.setupBanner}>
          <Text style={styles.setupTitle}>Hubungkan ke server PosBunda</Text>
          <Text style={styles.setupText}>
            Atur alamat server agar jadwal dan artikel dapat dimuat. Ketuk di sini untuk
            mulai.
          </Text>
          <Text style={styles.linkText}>Atur alamat server →</Text>
        </Pressable>
      ) : null}

      <SectionTitle
        title="Tentang Posyandu"
        action="Kenali kami"
        onAction={() => setTab("profile")}
      />
      <View style={styles.quickGrid}>
        <Pressable onPress={() => setTab("profile")} style={styles.quickCard}>
          <Text style={styles.quickIcon}>◉</Text>
          <Text style={styles.quickTitle}>Profil</Text>
          <Text style={styles.quickDetail}>Kenali Posyandu Nusa Indah</Text>
        </Pressable>
        <Pressable onPress={() => setTab("kms")} style={styles.quickCard}>
          <Text style={styles.quickIcon}>♡</Text>
          <Text style={styles.quickTitle}>KMS Warga</Text>
          <Text style={styles.quickDetail}>Cek informasi pertumbuhan anak</Text>
        </Pressable>
      </View>
      <View style={styles.quickGrid}>
        <Pressable onPress={() => setTab("articles")} style={styles.quickCard}>
          <Text style={[styles.quickIcon, styles.quickIconGold]}>✦</Text>
          <Text style={styles.quickTitle}>Artikel</Text>
          <Text style={styles.quickDetail}>Baca info kesehatan keluarga</Text>
        </Pressable>
        <Pressable onPress={() => setTab("contact")} style={styles.quickCard}>
          <Text style={styles.quickIcon}>✆</Text>
          <Text style={styles.quickTitle}>Kontak</Text>
          <Text style={styles.quickDetail}>Lokasi dan jam pelayanan</Text>
        </Pressable>
      </View>

      {landingManagement.length ? (
        <>
          <SectionTitle title="Kepengurusan Posyandu" />
          {landingManagement.map((member) => (
            <View key={member.id || member.jabatan} style={styles.panel}>
              <Text style={styles.sectionTitle}>
                {member.jabatan || "Pengurus Posyandu"}
              </Text>
              <Text style={styles.cardDescription}>{member.nama}</Text>
            </View>
          ))}
        </>
      ) : null}

      <SectionTitle
        title="Jadwal terdekat"
        action="Semua jadwal"
        onAction={() => setTab("schedule")}
      />
      {upcomingSchedule.length ? (
        <ScheduleCard item={upcomingSchedule[0]} />
      ) : (
        <View style={styles.panel}>
          <Text style={styles.panelText}>
            {apiBase
              ? "Belum ada jadwal mendatang. Tarik layar ke bawah untuk memuat ulang."
              : "Jadwal kegiatan akan tampil di sini setelah server terhubung."}
          </Text>
        </View>
      )}
      <SectionTitle title="Mitra Program" />
      <View
        accessibilityLabel="Logo mitra program bergerak dari kanan ke kiri"
        style={styles.partnerLogoCard}
      >
        <Animated.View
          style={[
            styles.partnerLogoTrack,
            { transform: [{ translateX: partnerMarqueeX }] },
          ]}
        >
          <Animated.Image
            source={require("./assets/logo-mhs-brdmpa.jpeg")}
            resizeMode="contain"
            style={styles.partnerLogo}
          />
          <Animated.Image
            source={require("./assets/logo-mhs-brdmpa.jpeg")}
            resizeMode="contain"
            style={styles.partnerLogo}
          />
        </Animated.View>
      </View>
      {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
    </>
  );

  const renderProfile = () => (
    <>
      <Text style={styles.pageTitle}>Profil Posyandu</Text>
      <Text style={styles.pageSubtitle}>Posyandu Nusa Indah · Desa Pedawang</Text>
      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Tentang kami</Text>
        <Text style={styles.cardDescription}>
          Posyandu Nusa Indah menyediakan informasi dan layanan kesehatan ibu,
          anak, serta keluarga di Desa Pedawang.
        </Text>
      </View>
      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Layanan</Text>
        <Text style={styles.cardDescription}>
          Pemantauan tumbuh kembang, imunisasi, edukasi kesehatan, dan pelayanan
          Posyandu untuk warga.
        </Text>
      </View>
      <AppButton
        title="Lihat jadwal pelayanan"
        onPress={() => setTab("schedule")}
      />
    </>
  );

  const renderContact = () => (
    <>
      <Text style={styles.pageTitle}>Kontak & Lokasi</Text>
      <Text style={styles.pageSubtitle}>Informasi pelayanan Posyandu Nusa Indah.</Text>
      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Lokasi pelayanan</Text>
        <Text style={styles.cardDescription}>
          {contactSettings.alamat || "Balai Desa Pedawang, Kecamatan Karanganyar."}
        </Text>
      </View>
      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Jam pelayanan</Text>
        <Text style={styles.cardDescription}>
          {contactSettings.jam_pelayanan || "Senin–Jumat, pukul 08.00–12.00 WIB."}
        </Text>
      </View>
      <Pressable
        onPress={() =>
          callPosBunda(
            emergencyContact?.kontak_hp ||
              contactSettings.no_wa ||
              POSBUNDA_PHONE,
          )
        }
        style={styles.panel}
      >
        <Text style={styles.sectionTitle}>
          {emergencyContact?.kontak_nama || "Telepon / WhatsApp"}
        </Text>
        <Text style={styles.cardDescription}>
          {emergencyContact?.kontak_hp ||
            contactSettings.no_wa ||
            POSBUNDA_PHONE}
        </Text>
        <Text style={styles.linkText}>Hubungi Posyandu →</Text>
      </Pressable>
      <Text style={styles.privacyNote}>
        Untuk memastikan jadwal layanan terbaru, periksa halaman Jadwal atau
        hubungi kader Posyandu di wilayah Anda.
      </Text>
    </>
  );

  const renderSchedule = () => (
    <>
      <Text style={styles.pageTitle}>Jadwal Posyandu</Text>
      <Text style={styles.pageSubtitle}>
        Catat waktu layanan berikutnya untuk ibu dan buah hati.
      </Text>
      {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
      {upcomingSchedule.length ? (
        upcomingSchedule.map((item, index) => (
          <ScheduleCard
            key={item.id_jadwal || `${item.tanggal}-${index}`}
            item={item}
          />
        ))
      ) : (
        <EmptyState
          title={apiBase ? "Belum ada jadwal mendatang" : "Server belum terhubung"}
          detail={
            apiBase
              ? "Silakan periksa kembali nanti atau tarik layar untuk memuat ulang."
              : "Atur alamat server PosBunda melalui ikon pengaturan di atas."
          }
        />
      )}
    </>
  );

  const renderKms = () => (
    <>
      <Text style={styles.pageTitle}>KMS Online</Text>
      <Text style={styles.pageSubtitle}>
        Lihat status dari catatan pertumbuhan anak yang terdaftar.
      </Text>
      <View style={styles.formCard}>
        <Text style={styles.inputLabel}>NIK anak</Text>
        <TextInput
          accessibilityLabel="NIK anak"
          value={nik}
          onChangeText={(value) => {
            setNik(value.replace(/\D/g, "").slice(0, 16));
            setKmsResult(null);
          }}
          placeholder="Masukkan 16 angka NIK"
          placeholderTextColor={COLORS.placeholder}
          keyboardType="number-pad"
          maxLength={16}
          style={styles.input}
        />
        <Text style={styles.privacyNote}>
          NIK pemeriksaan ini hanya digunakan untuk permintaan ke server. NIK yang
          dimasukkan pada data CRUD dapat tersimpan lokal saat offline. Gunakan HTTPS.
        </Text>
        <AppButton
          title={kmsLoading ? "Memeriksa..." : "Periksa KMS"}
          onPress={checkKms}
          disabled={kmsLoading}
        />
        {kmsLoading ? <ActivityIndicator color={COLORS.green} style={styles.spinner} /> : null}
      </View>
      {kmsResult ? (
        kmsResult.error ? (
          <View style={styles.resultError}>
            <Text style={styles.resultTitle}>Data belum dapat ditampilkan</Text>
            <Text style={styles.cardDescription}>{kmsResult.error}</Text>
          </View>
        ) : (
          <View style={styles.resultCard}>
            <Text style={styles.eyebrow}>STATUS PERTUMBUHAN</Text>
            <Text
              style={[
                styles.resultStatus,
                kmsResult.status === "Stunting" && { color: COLORS.red },
                kmsResult.status === "Resiko" && { color: COLORS.amber },
              ]}
            >
              {kmsResult.status}
            </Text>
            <Text style={styles.cardDescription}>
              Hasil ini merupakan informasi dari catatan yang tersedia, bukan diagnosis.
              Konsultasikan pertumbuhan anak dengan kader Posyandu atau tenaga kesehatan.
            </Text>
          </View>
        )
      ) : null}
    </>
  );

  const renderArticles = () => (
    <>
      <Text style={styles.pageTitle}>Artikel & Informasi</Text>
      <Text style={styles.pageSubtitle}>
        Informasi kesehatan keluarga dari Posyandu.
      </Text>
      {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
      {articles.length ? (
        articles.map((item, index) => (
          <ArticleCard
            key={item.id || `article-${index}`}
            item={item}
            onPress={() => setSelectedArticle(item)}
          />
        ))
      ) : (
        <EmptyState
          title={apiBase ? "Belum ada artikel" : "Server belum terhubung"}
          detail={
            apiBase
              ? "Artikel baru akan tampil di sini saat tersedia."
              : "Atur alamat server PosBunda melalui ikon pengaturan di atas."
          }
        />
      )}
    </>
  );

  const renderAdminMenu = () => {
    const availableResources = HEALTH_RESOURCES.filter(
      (item) =>
        !CRUD_HIDDEN_RESOURCES.has(item.key) &&
        (currentUser?.role !== "petugas_posyandu" ||
          !PETUGAS_RESTRICTED_RESOURCES.has(item.key)),
    );
    const groups = [...new Set(availableResources.map((item) => item.group))];
    return (
      <>
        <View style={styles.crudWelcome}>
          <Text style={styles.eyebrow}>RUANG PENGELOLAAN POSYANDU</Text>
          <Text style={styles.pageTitle}>CRUD Data</Text>
          <Text style={styles.crudWelcomeText}>
            Kelola data kesehatan, cari warga dengan NIK, dan pantau sinkronisasi.
          </Text>
        </View>
        <View style={styles.crudSearchCard}>
          <Text style={styles.sectionTitle}>Telusuri NIK</Text>
          <Text style={styles.cardDescription}>
            Cari data warga pada perangkat atau server PosBunda.
          </Text>
          <TextInput
            accessibilityLabel="Telusuri NIK"
            value={crudNik}
            onChangeText={(value) => {
              setCrudNik(value.replace(/\D/g, "").slice(0, 16));
              setCrudNikResults(null);
              setCrudNikError("");
            }}
            placeholder="Masukkan 16 angka NIK"
            placeholderTextColor={COLORS.placeholder}
            keyboardType="number-pad"
            maxLength={16}
            style={styles.crudNikInput}
          />
          <AppButton
            title={crudNikLoading ? "Mencari..." : "Telusuri NIK"}
            onPress={searchCrudNik}
            disabled={crudNikLoading}
          />
          {crudNikError ? (
            <Text style={styles.crudSearchMessage}>{crudNikError}</Text>
          ) : null}
          {crudNikResults ? (
            crudNikResults.length ? (
              crudNikResults.map(({ resource, row }, index) => (
                <Pressable
                  key={`${resource.key}-${row._localId}-${index}`}
                  accessibilityRole="button"
                  onPress={() => selectHealthResource(resource.key)}
                  style={styles.crudSearchResult}
                >
                  <View style={styles.crudSearchResultText}>
                    <Text style={styles.cardTitle}>
                      {row.nama || row.nama_lengkap || "Data warga"}
                    </Text>
                    <Text style={styles.cardMeta}>
                      {resource.label} · NIK {row.nik || row.NIK || crudNik}
                    </Text>
                  </View>
                  <Text style={styles.crudSearchArrow}>›</Text>
                </Pressable>
              ))
            ) : (
              <Text style={styles.crudSearchMessage}>
                Data dengan NIK tersebut belum ditemukan.
              </Text>
            )
          ) : null}
        </View>
        <Text style={styles.pageSubtitle}>
          Pilih kategori pada menu pengelolaan data.
        </Text>
        {groups.map((group) => (
          <View key={group} style={styles.crudMenuGroup}>
            <Text style={styles.crudGroupTitle}>{group}</Text>
            <View style={styles.crudMenuList}>
              {availableResources.filter((item) => item.group === group).map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => selectHealthResource(item.key)}
                  style={styles.crudMenuItem}
                >
                  <Text style={styles.crudMenuIcon}>▣</Text>
                  <View style={styles.crudMenuText}>
                    <Text style={styles.crudMenuLabel}>{item.label}</Text>
                    <Text style={styles.crudMenuCount}>
                      {records[item.key]?.length || 0} data di perangkat
                    </Text>
                  </View>
                  <Text style={styles.crudSearchArrow}>›</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        {outbox.length ? (
          <AppButton
            title={syncing ? "Menyinkronkan..." : "Sinkronkan perubahan"}
            onPress={syncQueue}
            disabled={!online || syncing}
            style={styles.formSubmit}
          />
        ) : null}
      </>
    );
  };

  const renderRecords = () => {
    const config = getRecordConfig(recordType) || {
      label: HEALTH_RESOURCES.find((item) => item.key === recordType)?.label || recordType,
      fields: [],
    };
    const allRecords = records[recordType] || [];
    const tableFilterDefinitions =
      RECORD_FILTER_DEFINITIONS[recordType] || [];
    const selectedTableFilters = recordFilters[recordType] || {};
    const tableFilterControls = [
      ...tableFilterDefinitions.map((filter) => ({
        key: filter.key,
        label: filter.label,
        value: selectedTableFilters[filter.key] || "",
        options: [
          { label: `Semua ${filter.label}`, value: "" },
          ...getRecordFilterOptions(recordType, filter).map((option) =>
            typeof option === "string"
              ? { label: option, value: option }
              : option,
          ),
        ],
        onChange: (value) =>
          setRecordFilters((current) => ({
            ...current,
            [recordType]: {
              ...(current[recordType] || {}),
              [filter.key]: value,
            },
          })),
      })),
      ...(recordType === "balita"
        ? [
            {
              key: "status_gizi",
              label: "Status Gizi",
              value: balitaStatusFilter,
              options: [
                { label: "Semua Status Gizi", value: "semua" },
                { label: "Normal", value: "normal" },
                { label: "Risiko", value: "risiko" },
                { label: "Stunting", value: "stunting" },
              ],
              onChange: setBalitaStatusFilter,
            },
          ]
        : []),
    ];
    const visibleRecords = getFilteredRecordRows(
      recordType,
      allRecords,
      records,
    );
    const availableResources = HEALTH_RESOURCES.filter(
      (item) =>
        !CRUD_HIDDEN_RESOURCES.has(item.key) &&
        (currentUser?.role !== "petugas_posyandu" ||
          !PETUGAS_RESTRICTED_RESOURCES.has(item.key)),
    );
    const schemaMessage =
      schemaErrors[recordType] ||
      (config.fields.length === 0
        ? online
          ? "Belum ada data contoh untuk membaca kolom formulir ini. Minta administrator menambahkan skema data di server."
          : "Skema formulir belum tersimpan di perangkat. Sambungkan internet dan muat data server."
        : "");
    return (
      <>
        <Pressable
          accessibilityRole="button"
          onPress={() => setTab("adminMenu")}
          style={styles.backToCategories}
        >
          <Text style={styles.linkText}>‹ Kembali ke kategori CRUD</Text>
        </Pressable>
        <Text style={styles.pageTitle}>{config?.label || "Data Kesehatan"}</Text>
        <Text style={styles.pageSubtitle}>
          Data disimpan di perangkat dan disinkronkan saat tersambung.
        </Text>
        {schemaMessage ? (
          <View style={styles.resultError}>
            <Text style={styles.resultTitle}>Formulir belum tersedia</Text>
            <Text style={styles.cardDescription}>{schemaMessage}</Text>
          </View>
        ) : null}

        <View style={styles.syncPanel}>
          <View style={styles.syncPanelHeading}>
            <View style={{ flex: 1 }}>
              <Text style={styles.syncPanelTitle}>
                {currentUser
                  ? `Masuk sebagai ${currentUser.nama_lengkap || currentUser.username || "pengguna"}`
                  : online
                    ? "Masuk untuk sinkronisasi"
                    : "Mode offline"}
              </Text>
              <Text style={styles.syncPanelText}>
                {outbox.length
                  ? `${outbox.length} perubahan menunggu dikirim ke server.`
                  : currentUser
                    ? "Data server tersinkron."
                    : "CRUD tetap bisa digunakan; perubahan akan menunggu sampai masuk."}
              </Text>
            </View>
            <Text style={[styles.networkBadge, online ? styles.onlineBadge : styles.offlineBadge]}>
              {online ? "ONLINE" : "OFFLINE"}
            </Text>
          </View>
          {syncError ? <Text style={styles.errorText}>{syncError}</Text> : null}
          {storageError ? <Text style={styles.errorText}>{storageError}</Text> : null}
          <View style={styles.syncActions}>
            {currentUser ? (
              <AppButton
                title={
                  !sessionVerified
                    ? "Periksa sesi"
                    : syncing
                    ? "Menyinkronkan..."
                    : outbox.length
                      ? "Sinkronkan sekarang"
                      : "Perbarui data"
                }
                onPress={async () => {
                  if (!sessionVerified) {
                    if (
                      sessionTokenRef.current &&
                      !isSessionExpired(sessionExpiresAtRef.current)
                    ) {
                      setSessionVerified(true);
                    } else {
                      await clearStoredSession();
                      openLogin("adminMenu");
                    }
                    return;
                  }
                  await syncQueue();
                  await loadProtectedRecords();
                }}
                disabled={!online || syncing}
                style={styles.syncActionButton}
              />
            ) : (
              <AppButton
                title={online ? "Masuk untuk sinkron" : "Perlu internet untuk masuk"}
                onPress={() => openLogin("adminMenu")}
                disabled={!online || !apiBase}
                style={styles.syncActionButton}
              />
            )}
            {currentUser ? (
              <Pressable onPress={logout} style={styles.logoutButton}>
                <Text style={styles.linkText}>Keluar</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.recordTypeRow}
        >
          {availableResources.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => {
                setRecordType(item.key);
                setOpenRecordFilter(null);
              }}
              style={[
                styles.recordTypeChip,
                recordType === item.key && styles.recordTypeChipActive,
              ]}
            >
              <Text
                style={[
                  styles.recordTypeText,
                  recordType === item.key && styles.recordTypeTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {tableFilterControls.length ? (
          <View style={styles.recordFiltersGrid}>
            {tableFilterControls.map((filter) => {
              const filterId = `${recordType}:${filter.key}`;
              const isOpen = openRecordFilter === filterId;
              const selectedOption = filter.options.find(
                (option) => String(option.value) === String(filter.value),
              );
              return (
                <View
                  key={filter.key}
                  style={[
                    styles.recordFilterGroup,
                    tableFilterControls.length === 1 &&
                      styles.recordFilterGroupFull,
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isOpen }}
                    onPress={() =>
                      setOpenRecordFilter((current) =>
                        current === filterId ? null : filterId,
                      )
                    }
                    style={[
                      styles.recordFilterButton,
                      isOpen && styles.recordFilterButtonActive,
                    ]}
                  >
                    <View style={styles.recordFilterButtonText}>
                      <Text style={styles.recordFilterLabel}>
                        {filter.label}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={styles.recordFilterValue}
                      >
                        {selectedOption?.label ||
                          (filter.value
                            ? String(filter.value)
                            : `Semua ${filter.label}`)}
                      </Text>
                    </View>
                    <Text style={styles.recordFilterChevron}>
                      {isOpen ? "⌃" : "⌄"}
                    </Text>
                  </Pressable>
                  {isOpen ? (
                    <ScrollView
                      style={styles.recordFilterDropdown}
                      nestedScrollEnabled
                      keyboardShouldPersistTaps="handled"
                    >
                      {filter.options.map((option, index) => {
                        const selected =
                          String(filter.value) === String(option.value);
                        return (
                          <Pressable
                            key={`${filter.key}-${option.value}`}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            onPress={() => {
                              filter.onChange(option.value);
                              setOpenRecordFilter(null);
                            }}
                            style={[
                              styles.recordFilterOption,
                              index === filter.options.length - 1 &&
                                styles.recordFilterOptionLast,
                              selected && styles.recordFilterOptionSelected,
                            ]}
                          >
                            <Text
                              style={[
                                styles.recordFilterOptionText,
                                selected &&
                                  styles.recordFilterOptionTextSelected,
                              ]}
                            >
                              {option.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={styles.recordsHeading}>
          <Text style={styles.sectionTitle}>
            {config.label} ({visibleRecords.length})
          </Text>
          <View style={styles.recordToolbar}>
            <AppButton
              title={pdfLoading ? "Membuat..." : "Cetak PDF"}
              onPress={exportRecordsPdf}
              disabled={
                syncing ||
                pdfLoading ||
                spreadsheetLoading ||
                visibleRecords.length === 0
              }
              style={[styles.addButton, styles.toolbarButton]}
              secondary
            />
            <AppButton
              title={spreadsheetLoading ? "Export..." : "Export"}
              onPress={exportRecordsSpreadsheet}
              disabled={
                syncing ||
                pdfLoading ||
                spreadsheetLoading ||
                visibleRecords.length === 0
              }
              style={[styles.addButton, styles.toolbarButton]}
              secondary
            />
            <AppButton
              title="+ Tambah"
              onPress={() => openRecordForm()}
              disabled={
                syncing ||
                pdfLoading ||
                spreadsheetLoading ||
                config.fields.length === 0
              }
              style={[styles.addButton, styles.toolbarButton]}
            />
          </View>
        </View>

        {visibleRecords.length ? (
          visibleRecords.map((row) => {
            const child = getChildByReference(
              recordsRef.current,
              [row._balitaLocalId, row.balitaId],
            );
            const titleField = config.fields.find((field) =>
              /nama|judul|kegiatan/i.test(field.label || field.key),
            );
            const title =
              row.nama ||
              child?.nama ||
              row.balita_nama ||
              row.namaBalita ||
              row.jenis ||
              (titleField ? row[titleField.key] : null) ||
              config.label;
            const nutritionStatus =
              recordType === "balita"
                ? getChildNutritionStatusLabel(
                    getChildNutritionStatus(row, records),
                  )
                : null;
            const detail =
              recordType === "balita"
                ? [
                    row.nik,
                    row.tglLahir,
                    row.alamat,
                    `Status gizi: ${nutritionStatus}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : recordType === "ibu"
                  ? [row.status, row.noHp, row.alamat].filter(Boolean).join(" · ")
                  : [
                      row.tanggal,
                      recordType === "pertumbuhan"
                        ? [row.berat && `${row.berat} kg`, row.tinggi && `${row.tinggi} cm`]
                            .filter(Boolean)
                            .join(" · ")
                        : row.petugas,
                    ]
                      .filter(Boolean)
                      .join(" · ");
            const genericDetail = config.fields
              .filter(
                (field) =>
                  !/nik|nama|password|token/i.test(
                    `${field.key} ${field.label}`,
                  ) &&
                  row[field.key] != null &&
                  row[field.key] !== "",
              )
              .slice(0, 2)
              .map((field) => `${field.label}: ${row[field.key]}`)
              .join(" · ");
            return (
              <View key={row._localId} style={styles.recordCard}>
                <View style={styles.recordRowHeading}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{title}</Text>
                  <Text
                    style={[
                      styles.recordState,
                      row._syncState === "synced"
                        ? styles.recordStateSynced
                        : styles.recordStatePending,
                    ]}
                  >
                    {row._syncState === "synced"
                      ? "Tersinkron"
                      : row._syncState === "pending_delete"
                        ? "Menunggu hapus"
                        : "Tersimpan lokal"}
                  </Text>
                </View>
                {detail || genericDetail ? (
                  <Text style={styles.cardMeta}>{detail || genericDetail}</Text>
                ) : null}
                {row._syncState === "pending" &&
                outbox.some(
                  (operation) =>
                    operation.localId === row._localId && operation.error,
                ) ? (
                  <Text style={styles.errorText}>Perubahan menunggu perbaikan/sinkronisasi.</Text>
                ) : null}
                <View style={styles.recordActions}>
                  {row._syncState === "pending_delete" ? (
                    <Pressable
                      onPress={() => undoDeleteRecord(row)}
                      disabled={syncing}
                      style={styles.rowAction}
                    >
                      <Text style={styles.linkText}>Batal hapus</Text>
                    </Pressable>
                  ) : (
                    <>
                      <Pressable
                        onPress={() => openRecordForm(row)}
                        disabled={syncing}
                        style={styles.rowAction}
                      >
                        <Text style={styles.linkText}>Ubah</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => requestDeleteRecord(row)}
                        disabled={syncing}
                        style={styles.rowAction}
                      >
                        <Text style={styles.deleteText}>Hapus</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              </View>
            );
          })
        ) : (
          <EmptyState
            title={`Belum ada ${config.label.toLowerCase()}`}
            detail={
              online && currentUser
                ? "Data server akan tampil di sini setelah selesai dimuat."
                : "Tambahkan data baru. Data akan tersimpan di perangkat meskipun offline."
            }
          />
        )}
        <Text style={styles.localPrivacyNote}>
          Data kesehatan dan NIK yang belum tersinkron disimpan di penyimpanan aplikasi
          pada perangkat ini. Gunakan kunci layar dan jangan berbagi perangkat.
        </Text>
      </>
    );
  };

  const renderRecordForm = () => {
    const config = getRecordConfig(recordType) || {
      label: HEALTH_RESOURCES.find((item) => item.key === recordType)?.label || recordType,
      fields: [],
    };
    const birthDateField = config.fields.find(
      (field) => field.type === "date" && isBirthDateField(field),
    );
    const ageValue = birthDateField
      ? getAgeLabel(formValues[birthDateField.key])
      : "";
    const handleDateChange = (event, selectedDate, fieldKey) => {
      if (event?.type === "dismissed") {
        setDatePickerField(null);
        setDatePickerDraft(null);
        return;
      }
      if (!selectedDate || !fieldKey) return;
      if (Platform.OS === "ios") {
        setDatePickerDraft(selectedDate);
      } else {
        setFormValues((current) => ({
          ...current,
          [fieldKey]: getDateOnly(selectedDate),
        }));
        setDatePickerField(null);
        setDatePickerDraft(null);
      }
    };
    return (
      <Modal
        visible={formVisible}
        animationType="slide"
        onRequestClose={() => setFormVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.formModalKeyboard}
        >
          <SafeAreaView style={styles.formModal} edges={["top", "bottom"]}>
            <View style={styles.formModalHeader}>
              <Pressable onPress={() => setFormVisible(false)}>
                <Text style={styles.linkText}>Batal</Text>
              </Pressable>
              <Text style={styles.formModalTitle}>
                {editingRecord ? "Ubah" : "Tambah"} {config.label}
              </Text>
              <View style={{ width: 36 }} />
            </View>
            <ScrollView
              style={styles.formModalScroll}
              contentContainerStyle={[
                styles.formModalContent,
                { paddingBottom: Math.max(35, insets.bottom + 24) },
              ]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
              automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
            >
            {!online ? (
              <View style={styles.offlineHint}>
                <Text style={styles.offlineHintText}>
                  Offline — data disimpan lokal dan menunggu sinkronisasi.
                </Text>
              </View>
            ) : null}
            {config.fields.map((field) => {
              const value = String(formValues[field.key] ?? "");
              const parentField = isParentField(recordType, field);
              const selectedParent = parentField
                ? findParentRecord(records.orang_tua || [], field, value)
                : null;
              const parentQuery = selectedParent
                ? getParentName(selectedParent)
                : value;
              const matchingParents = parentField && parentQuery.trim()
                ? (records.orang_tua || [])
                    .filter((parent) =>
                      getParentName(parent)
                        .toLowerCase()
                        .includes(parentQuery.trim().toLowerCase()),
                    )
                    .slice(0, 8)
                : [];
              const selectedChild =
                field.type === "child"
                  ? getChildByReference(records, value)
                  : null;
              const childQuery =
                childDropdownField === field.key
                  ? childSearch
                  : selectedChild?.nama || "";
              const matchingChildren =
                field.type === "child" && childDropdownField === field.key
                  ? (records.balita || [])
                      .filter((child) => child._syncState !== "pending_delete")
                      .filter((child) =>
                        !childQuery.trim() ||
                        String(child.nama || "")
                          .toLowerCase()
                          .includes(childQuery.trim().toLowerCase()),
                      )
                      .slice(0, 8)
                  : [];
              return (
              <View key={field.key} style={styles.formField}>
                <Text style={styles.inputLabel}>
                  {field.label}{field.required ? " *" : ""}
                </Text>
                {field.type === "age" ? (
                  <View style={styles.computedField}>
                    <Text style={styles.computedFieldValue}>
                      {ageValue || "Isi tanggal lahir untuk menghitung usia"}
                    </Text>
                  </View>
                ) : parentField ? (
                  <View>
                    <TextInput
                      accessibilityLabel={field.label}
                      value={parentQuery}
                      onChangeText={(text) => {
                        setFormValues((current) => ({
                          ...current,
                          [field.key]: text,
                        }));
                        setFormError("");
                      }}
                      placeholder="Ketik nama orang tua"
                      placeholderTextColor={COLORS.placeholder}
                      autoCapitalize="words"
                      style={styles.input}
                    />
                    {parentLoading ? (
                      <Text style={styles.parentHelp}>Memuat data orang tua...</Text>
                    ) : null}
                    {parentLoadError ? (
                      <Text style={styles.errorText}>{parentLoadError}</Text>
                    ) : null}
                    {!parentLoading &&
                    online &&
                    (!records.orang_tua?.length || parentLoadError) ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={async () => {
                          try {
                            await loadParentRecords();
                          } catch (error) {
                            setParentLoadError(
                              error?.message ||
                                "Data orang tua tidak dapat dimuat dari server.",
                            );
                          }
                        }}
                        style={styles.parentRetry}
                      >
                        <Text style={styles.linkText}>Muat ulang daftar orang tua</Text>
                      </Pressable>
                    ) : null}
                    {matchingParents.length ? (
                      <View style={styles.parentOptions}>
                        {matchingParents.map((parent, index) => (
                          <Pressable
                            key={
                              parent._localId ||
                              parent.id_orang_tua ||
                              parent.orang_tua_id ||
                              parent.id ||
                              `orang-tua-${index}`
                            }
                            onPress={() => {
                              setFormValues((current) => ({
                                ...current,
                                [field.key]: getParentFieldValue(parent, field),
                              }));
                              setFormError("");
                            }}
                            style={styles.parentOption}
                          >
                            <Text style={styles.parentOptionName}>
                              {getParentName(parent)}
                            </Text>
                            {parent.nik ? (
                              <Text style={styles.parentOptionMeta}>
                                NIK {parent.nik}
                              </Text>
                            ) : null}
                          </Pressable>
                        ))}
                      </View>
                    ) : parentQuery.trim() ? (
                      <Text style={styles.parentHelp}>
                        Tidak ada nama orang tua yang cocok.
                      </Text>
                    ) : !records.orang_tua?.length ? (
                      <Text style={styles.parentHelp}>
                        Data orang tua belum tersedia di perangkat.
                      </Text>
                    ) : null}
                  </View>
                ) : field.type === "select" ? (
                  <View style={styles.choiceRow}>
                    {field.options.map((option) => {
                      const optionValue =
                        typeof option === "string" ? option : option.value;
                      const optionLabel =
                        typeof option === "string" ? option : option.label;
                      const selected =
                        String(formValues[field.key] ?? "") === String(optionValue);
                      return (
                        <Pressable
                          key={optionValue}
                          onPress={() =>
                            setFormValues((current) => ({
                              ...current,
                              [field.key]: optionValue,
                            }))
                          }
                          style={[styles.choiceChip, selected && styles.choiceChipSelected]}
                        >
                          <Text
                            style={[
                              styles.choiceText,
                              selected && styles.choiceTextSelected,
                            ]}
                          >
                            {optionLabel}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : field.type === "child" ? (
                  <View>
                    <TextInput
                      accessibilityLabel={field.label}
                      value={childQuery}
                      onFocus={() => {
                        setChildDropdownField(field.key);
                        setChildSearch(selectedChild?.nama || "");
                      }}
                      onChangeText={(text) => {
                        setChildDropdownField(field.key);
                        setChildSearch(text);
                        setFormValues((current) => ({
                          ...current,
                          [field.key]: "",
                        }));
                        setFormError("");
                      }}
                      placeholder="Cari nama balita"
                      placeholderTextColor={COLORS.placeholder}
                      autoCapitalize="words"
                      style={styles.input}
                    />
                    {childDropdownField === field.key ? (
                      <View style={styles.parentOptions}>
                        {matchingChildren.map((child, index) => (
                          <Pressable
                            key={child._localId || child.id || `balita-${index}`}
                            onPress={() => {
                              setFormValues((current) => ({
                                ...current,
                                [field.key]: child._localId,
                              }));
                              setChildSearch(child.nama || "");
                              setChildDropdownField(null);
                            }}
                            style={styles.parentOption}
                          >
                            <Text style={styles.parentOptionName}>
                              {child.nama || "Tanpa nama"}
                            </Text>
                            {child._syncState !== "synced" ? (
                              <Text style={styles.parentOptionMeta}>
                                Tersimpan lokal
                              </Text>
                            ) : null}
                          </Pressable>
                        ))}
                        {matchingChildren.length === 0 ? (
                          <Text style={styles.parentHelp}>
                            {records.balita?.length
                              ? "Nama balita tidak ditemukan."
                              : "Tambahkan data balita terlebih dahulu."}
                          </Text>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                ) : field.type === "date" ? (
                  <View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Pilih ${field.label}`}
                      onPress={() => {
                        setDatePickerField(field.key);
                        setDatePickerDraft(getDatePickerValue(value));
                      }}
                      style={styles.dateInput}
                    >
                      <Text
                        style={[
                          styles.dateInputText,
                          !value && styles.dateInputPlaceholder,
                        ]}
                      >
                        {value ? formatDate(value) : "Pilih tanggal"}
                      </Text>
                      <Text style={styles.dateInputIcon}>▦</Text>
                    </Pressable>
                    {datePickerField === field.key ? (
                      <View style={styles.datePickerPanel}>
                        <DateTimePicker
                          value={datePickerDraft || getDatePickerValue(value)}
                          mode="date"
                          display={Platform.OS === "ios" ? "spinner" : "default"}
                          onChange={(event, selectedDate) =>
                            handleDateChange(event, selectedDate, field.key)
                          }
                        />
                        {Platform.OS === "ios" ? (
                          <AppButton
                            title="Selesai"
                            secondary
                            onPress={() => {
                              if (datePickerField && datePickerDraft) {
                                setFormValues((current) => ({
                                  ...current,
                                  [datePickerField]:
                                    getDateOnly(datePickerDraft),
                                }));
                              }
                              setDatePickerField(null);
                              setDatePickerDraft(null);
                            }}
                            style={styles.datePickerDone}
                          />
                        ) : null}
                      </View>
                    ) : null}
                    {isBirthDateField(field) && !config.fields.some(
                      (item) => item.type === "age",
                    ) ? (
                      <Text style={styles.parentHelp}>
                        Usia: {ageValue || "akan dihitung setelah tanggal lahir dipilih"}
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <TextInput
                    accessibilityLabel={field.label}
                    value={value}
                    onChangeText={(value) =>
                      setFormValues((current) => ({
                        ...current,
                        [field.key]:
                          field.maxLength ? value.slice(0, field.maxLength) : value,
                      }))
                    }
                    placeholder={`Masukkan ${field.label.toLowerCase()}`}
                    placeholderTextColor={COLORS.placeholder}
                    keyboardType={
                      field.type === "number"
                        ? "decimal-pad"
                        : field.keyboardType || "default"
                    }
                    multiline={Boolean(field.multiline || field.type === "multiline")}
                    textAlignVertical={field.multiline ? "top" : "center"}
                    style={[
                      styles.input,
                      (field.multiline || field.type === "multiline") &&
                        styles.multilineInput,
                    ]}
                  />
                )}
              </View>
              );
            })}
            {parentLoadError && !config.fields.some((field) =>
              isParentField(recordType, field),
            ) ? (
              <Text style={styles.errorText}>{parentLoadError}</Text>
            ) : null}
            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
            <Text style={styles.localPrivacyNote}>
              {online && currentUser
                ? "Data akan langsung dikirim ke server. Jika koneksi terputus, data masuk antrean lokal."
                : "Data tersimpan di perangkat. Masuk dan sambungkan internet untuk mengirimnya ke server."}
            </Text>
            <AppButton
              title={editingRecord ? "Simpan perubahan" : "Simpan data"}
              onPress={saveRecord}
              disabled={syncing}
              style={styles.formSubmit}
            />
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    );
  };

  if (!hydrated || !sessionStorageReady) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <StatusBar
          barStyle={darkMode ? "light-content" : "dark-content"}
          backgroundColor={COLORS.background}
        />
        <View style={styles.startupLoading}>
          <View style={styles.startupLogoFrame}>
            <Animated.Image
              source={require("./assets/app-icon.png")}
              resizeMode="contain"
              style={styles.startupLogo}
            />
          </View>
          <Text style={styles.startupBrand}>PosBunda</Text>
          <Text style={styles.startupLoadingText}>
            Menyiapkan data dan sesi Anda
          </Text>
          <Animated.View
            style={[
              styles.startupPulse,
              {
                opacity: startupPulse,
                transform: [{ scale: startupPulse }],
              },
            ]}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <StatusBar
          barStyle={darkMode ? "light-content" : "dark-content"}
          backgroundColor={COLORS.background}
        />
      <View style={styles.appHeader}>
        <View>
          <Text style={styles.brand}>PosBunda</Text>
          <Text style={styles.brandCaption}>
            {online ? "Online" : "Offline"}
            {outbox.length ? ` · ${outbox.length} perubahan menunggu` : ""}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isAuthenticated ? "Keluar" : "Masuk"}
            onPress={() => (isAuthenticated ? logout() : openLogin())}
            style={styles.headerLoginButton}
          >
            <Text style={styles.headerLoginText}>
              {isAuthenticated ? "Keluar" : "Masuk"}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={darkMode ? "Aktifkan mode siang" : "Aktifkan mode malam"}
            onPress={() => setDarkMode((current) => !current)}
            style={styles.themeButton}
          >
            <Text style={styles.themeButtonText}>{darkMode ? "☀" : "☾"}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pengaturan server"
            onPress={openSettings}
            style={styles.settingsButton}
          >
            <Text style={styles.settingsIcon}>⚙</Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={COLORS.green} size="small" />
          <Text style={styles.loadingText}>Memuat informasi Posyandu...</Text>
        </View>
      ) : null}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={async () => {
              if (tab === "records") {
                await syncQueue();
                await loadProtectedRecords();
              } else {
                await loadContent();
              }
            }}
            tintColor={COLORS.green}
          />
        }
      >
        {tab === "home" && (isAuthenticated ? renderDashboard() : renderHome())}
        {tab === "profile" && !isAuthenticated && renderProfile()}
        {tab === "contact" && !isAuthenticated && renderContact()}
        {tab === "schedule" && renderSchedule()}
        {tab === "adminMenu" && isAuthenticated && renderAdminMenu()}
        {tab === "records" && isAuthenticated && renderRecords()}
        {tab === "kms" && renderKms()}
        {tab === "articles" && renderArticles()}
      </ScrollView>

        <SafeAreaView
          style={styles.tabBarSafeArea}
          edges={["bottom"]}
        >
          <View style={styles.tabBar}>
            {!isAuthenticated ? (
              <View style={styles.tabSwipeHint}>
                <Text style={styles.tabSwipeArrow}>‹</Text>
                <Text style={styles.tabSwipeHintText}>
                  Geser ke kiri / kanan untuk menu lainnya
                </Text>
                <Text style={styles.tabSwipeArrow}>›</Text>
              </View>
            ) : null}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabBarContent}
            >
              {(isAuthenticated ? ADMIN_TABS : PUBLIC_TABS).map((item) => {
                const selected = tab === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setTab(item.key)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    style={styles.tabItem}
                  >
                    <Text style={[styles.tabIcon, selected && styles.tabSelected]}>
                      {item.icon}
                    </Text>
                    <Text style={[styles.tabLabel, selected && styles.tabSelected]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </SafeAreaView>

      {renderRecordForm()}

      <Modal
        visible={loginVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setLoginVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.loginModalBackdrop}
        >
          <ScrollView
            style={styles.loginModalScroll}
            contentContainerStyle={styles.loginModalScrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          >
            <View
              style={[
                styles.settingsSheet,
                styles.loginSheet,
                { paddingBottom: Math.max(28, insets.bottom + 16) },
              ]}
            >
              <View style={styles.sheetHandle} />
              <Pressable
                onPress={() => {
                  setLoginVisible(false);
                  setLoginPassword("");
                }}
                style={styles.loginClose}
              >
                <Text style={styles.linkText}>Tutup</Text>
              </Pressable>
              <Text style={styles.pageTitle}>
                Masuk {loginRole === "admin" ? "Admin" : "Petugas"}
              </Text>
              <Text style={styles.pageSubtitle}>
                Pilih jenis akun untuk melanjutkan ke layanan PosBunda.
              </Text>
              <View style={styles.loginRoleChoices}>
                {[
                  {
                    key: "admin",
                    title: "Admin",
                    detail: "Kelola seluruh data dan layanan",
                    icon: "▣",
                  },
                  {
                    key: "petugas",
                    title: "Petugas",
                    detail: "Kelola pelayanan Posyandu",
                    icon: "♡",
                  },
                ].map((role) => (
                  <Pressable
                    key={role.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: loginRole === role.key }}
                    onPress={() => {
                      setLoginRole(role.key);
                      setLoginError("");
                    }}
                    style={[
                      styles.loginRoleCard,
                      loginRole === role.key && styles.loginRoleCardSelected,
                    ]}
                  >
                    <Text style={styles.loginRoleIcon}>{role.icon}</Text>
                    <Text
                      style={[
                        styles.loginRoleTitle,
                        loginRole === role.key && styles.loginRoleTitleSelected,
                      ]}
                    >
                      {role.title}
                    </Text>
                    <Text style={styles.loginRoleDetail}>{role.detail}</Text>
                  </Pressable>
                ))}
              </View>
              {!online || !apiBase || loginError ? (
                <Text style={styles.errorText}>
                  {!online
                    ? "tidak ada internet, nyalakan internet data atau wifi internet yang tersedia"
                    : !apiBase
                      ? "koneksi tidak terhubung ke server pastikan internet berjalan cepat"
                      : loginError}
                </Text>
              ) : null}
              <Text style={styles.inputLabel}>Username</Text>
              <TextInput
                accessibilityLabel="Username"
                value={loginUsername}
                onChangeText={(value) => {
                  setLoginUsername(value);
                  setLoginError("");
                }}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Username"
                placeholderTextColor={COLORS.placeholder}
                style={styles.input}
              />
              <Text style={[styles.inputLabel, styles.passwordLabel]}>Password</Text>
              <TextInput
                accessibilityLabel="Password"
                value={loginPassword}
                onChangeText={(value) => {
                  setLoginPassword(value);
                  setLoginError("");
                }}
                secureTextEntry
                placeholder="Password"
                placeholderTextColor={COLORS.placeholder}
                style={styles.input}
              />
              <AppButton
                title={
                  loginLoading
                    ? "Memeriksa..."
                    : `Masuk sebagai ${loginRole === "admin" ? "Admin" : "Petugas"}`
                }
                onPress={submitLogin}
                disabled={loginLoading || !online}
                style={styles.loginSubmit}
              />
              {!online || !apiBase ? (
                <AppButton
                  title={!online ? "Nanti, gunakan mode offline" : "Atur server"}
                  secondary
                  onPress={() => {
                    setLoginVisible(false);
                    setLoginPassword("");
                    if (online && !apiBase) {
                      setUrlDraft(apiBase);
                      setSettingsVisible(true);
                    }
                  }}
                  style={styles.cancelButton}
                />
              ) : null}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={settingsVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSettingsVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <ScrollView
            style={styles.modalSheetScroll}
            contentContainerStyle={styles.modalSheetScrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          >
            <View
              style={[
                styles.settingsSheet,
                { paddingBottom: Math.max(28, insets.bottom + 16) },
              ]}
            >
              <View style={styles.sheetHandle} />
              <Text style={styles.pageTitle}>Hubungkan server</Text>
              <Text style={styles.pageSubtitle}>
                Masukkan alamat website PosBunda yang memiliki API jadwal, artikel, dan
                KMS. Alamat dan data offline tersimpan di perangkat.
              </Text>
              <Text style={styles.inputLabel}>Alamat server</Text>
              <TextInput
                accessibilityLabel="Alamat server PosBunda"
                value={urlDraft}
                onChangeText={setUrlDraft}
                placeholder={DEFAULT_API_BASE_URL}
                placeholderTextColor={COLORS.placeholder}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                style={styles.input}
              />
              <Text style={styles.privacyNote}>
                Di HP, jangan gunakan localhost. Untuk uji lokal, gunakan alamat IP
                komputer pada Wi-Fi yang sama. Untuk akses jarak jauh, gunakan HTTPS.
              </Text>
              <AppButton title="Simpan alamat server" onPress={saveServerUrl} />
              <AppButton
                title="Batal"
                secondary
                onPress={() => setSettingsVisible(false)}
                style={styles.cancelButton}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={Boolean(selectedArticle)}
        animationType="slide"
        onRequestClose={() => setSelectedArticle(null)}
      >
        <SafeAreaView style={styles.articleModal}>
          <View style={styles.articleModalHeader}>
            <Pressable
              onPress={() => setSelectedArticle(null)}
              accessibilityRole="button"
            >
              <Text style={styles.linkText}>← Kembali</Text>
            </Pressable>
          </View>
          {selectedArticle ? (
            <ScrollView contentContainerStyle={styles.articleModalContent}>
              <Text style={styles.articleCategory}>
                {selectedArticle.jenis_artikel || "INFORMASI KESEHATAN"}
              </Text>
              <Text style={styles.articleTitle}>
                {selectedArticle.judul_artikel || "Artikel Posyandu"}
              </Text>
              <Text style={styles.cardMeta}>
                {selectedArticle.nama_penginput || "Petugas Posyandu"}
              </Text>
              <Text style={styles.articleBody}>
                {selectedArticle.isi_artikel ||
                  selectedArticle.keterangan_artikel ||
                  "Isi artikel belum tersedia."}
              </Text>
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
      </SafeAreaView>
  );
}

function createStyles(COLORS) {
  return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  tabBarSafeArea: { backgroundColor: COLORS.white },
  appHeader: {
    minHeight: 68,
    paddingHorizontal: 22,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.background,
  },
  brand: { color: COLORS.green, fontSize: 21, fontWeight: "800", letterSpacing: -0.5 },
  brandCaption: { color: COLORS.muted, fontSize: 11, marginTop: 1 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerLoginButton: {
    minHeight: 40,
    paddingHorizontal: 12,
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: COLORS.greenLight,
  },
  headerLoginText: { color: COLORS.green, fontSize: 12, fontWeight: "800" },
  themeButton: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  themeButtonText: { color: COLORS.green, fontSize: 21, fontWeight: "700" },
  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  settingsIcon: { fontSize: 20, color: COLORS.green },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingBottom: 8,
  },
  loadingText: { color: COLORS.muted, fontSize: 12 },
  startupLoading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: COLORS.background,
  },
  startupLogoFrame: {
    width: 132,
    height: 132,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 38,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  startupLogo: { width: 118, height: 118, borderRadius: 30 },
  startupBrand: {
    color: COLORS.green,
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginTop: 19,
  },
  startupLoadingText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 5,
  },
  startupPulse: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.gold,
    marginTop: 18,
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 9, paddingBottom: 30 },
  hero: {
    overflow: "hidden",
    backgroundColor: COLORS.heroBackground,
    borderRadius: 25,
    padding: 23,
    marginBottom: 25,
  },
  dashboardWelcome: {
    borderRadius: 20,
    padding: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  dashboardTitle: {
    color: COLORS.ink,
    fontSize: 28,
    fontWeight: "800",
    marginTop: 9,
  },
  dashboardSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  dashboardMetrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  dashboardMetric: {
    flexBasis: "47%",
    flexGrow: 1,
    minHeight: 119,
    justifyContent: "center",
    padding: 15,
    borderRadius: 18,
  },
  dashboardMetricIcon: {
    color: COLORS.buttonText,
    fontSize: 20,
    fontWeight: "700",
  },
  dashboardMetricValue: {
    color: COLORS.buttonText,
    fontSize: 27,
    fontWeight: "800",
    marginTop: 7,
  },
  dashboardMetricLabel: {
    color: COLORS.buttonText,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 1,
  },
  dashboardSyncNotice: {
    padding: 15,
    borderRadius: 16,
    backgroundColor: COLORS.greenLight,
    marginBottom: 19,
  },
  dashboardSyncTitle: {
    color: COLORS.green,
    fontSize: 13,
    fontWeight: "800",
  },
  dashboardSyncText: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: COLORS.heroEyebrow,
  },
  heroTitle: {
    color: COLORS.heroText,
    fontSize: 31,
    lineHeight: 37,
    fontWeight: "800",
    letterSpacing: -0.8,
    marginTop: 12,
  },
  heroSubtitle: {
    color: COLORS.heroSubtitle,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
    maxWidth: 245,
  },
  heroButton: { alignSelf: "flex-start", marginTop: 18 },
  heroDecor: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    right: -53,
    top: 76,
    borderWidth: 24,
    borderColor: "rgba(255,255,255,0.08)",
  },
  button: {
    minHeight: 46,
    borderRadius: 14,
    paddingHorizontal: 17,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.button,
  },
  buttonSecondary: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: COLORS.buttonText, fontSize: 14, fontWeight: "700" },
  buttonTextSecondary: { color: COLORS.ink },
  setupBanner: {
    borderRadius: 18,
    padding: 17,
    backgroundColor: COLORS.setupBackground,
    borderWidth: 1,
    borderColor: COLORS.setupBorder,
    marginBottom: 24,
  },
  setupTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  setupText: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 5 },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    marginTop: 3,
  },
  sectionTitle: { color: COLORS.ink, fontSize: 18, fontWeight: "800" },
  linkText: { color: COLORS.green, fontSize: 12, fontWeight: "700" },
  quickGrid: { flexDirection: "row", gap: 11, marginBottom: 24 },
  dataAccessCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 18,
    padding: 15,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 23,
  },
  dataAccessIcon: { color: COLORS.green, fontSize: 24, fontWeight: "700" },
  quickCard: {
    flex: 1,
    minHeight: 139,
    padding: 15,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickIcon: { color: COLORS.green, fontSize: 26, fontWeight: "700" },
  quickIconGold: { color: COLORS.gold },
  quickTitle: { color: COLORS.ink, fontSize: 14, fontWeight: "800", marginTop: 10 },
  quickDetail: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
  crudWelcome: {
    borderRadius: 19,
    padding: 18,
    backgroundColor: COLORS.greenLight,
    marginBottom: 15,
  },
  crudWelcomeText: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 7 },
  crudSearchCard: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 19,
  },
  crudNikInput: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    color: COLORS.ink,
    fontSize: 14,
    backgroundColor: COLORS.inputBackground,
    marginTop: 13,
    marginBottom: 10,
  },
  crudSearchMessage: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 10 },
  crudSearchResult: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 11,
  },
  crudSearchResultText: { flex: 1 },
  crudSearchArrow: { color: COLORS.green, fontSize: 22, fontWeight: "700", paddingLeft: 10 },
  crudMenuGroup: { marginBottom: 18 },
  crudGroupTitle: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  crudMenuList: {
    overflow: "hidden",
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  crudMenuItem: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  crudMenuIcon: { color: COLORS.green, fontSize: 18, fontWeight: "700", marginRight: 12 },
  crudMenuText: { flex: 1 },
  crudMenuLabel: { color: COLORS.ink, fontSize: 13, fontWeight: "700" },
  crudMenuCount: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  panel: {
    borderRadius: 17,
    padding: 17,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
  },
  panelText: { color: COLORS.muted, fontSize: 13, lineHeight: 19 },
  pageTitle: { color: COLORS.ink, fontSize: 24, fontWeight: "800", letterSpacing: -0.4 },
  pageSubtitle: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 6, marginBottom: 21 },
  listCard: {
    flexDirection: "row",
    gap: 13,
    backgroundColor: COLORS.white,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 11,
  },
  dateBadge: {
    width: 48,
    height: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.greenLight,
  },
  dateBadgeMonth: { color: COLORS.green, fontSize: 10, fontWeight: "700" },
  dateBadgeDay: { color: COLORS.green, fontSize: 18, fontWeight: "800" },
  listCardContent: { flex: 1 },
  cardTitle: { color: COLORS.ink, fontSize: 14, fontWeight: "800", lineHeight: 20 },
  cardMeta: { color: COLORS.muted, fontSize: 11, lineHeight: 17, marginTop: 4 },
  cardDescription: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 8 },
  emptyState: {
    alignItems: "center",
    padding: 26,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: { color: COLORS.ink, fontSize: 15, fontWeight: "800", textAlign: "center" },
  emptyText: { color: COLORS.muted, fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 7 },
  errorText: { color: COLORS.red, fontSize: 12, lineHeight: 17, marginBottom: 10 },
  formCard: {
    padding: 18,
    borderRadius: 19,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputLabel: { color: COLORS.ink, fontSize: 12, fontWeight: "800", marginBottom: 8 },
  input: {
    minHeight: 49,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    color: COLORS.ink,
    fontSize: 14,
    backgroundColor: COLORS.inputBackground,
  },
  privacyNote: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 9, marginBottom: 15 },
  spinner: { marginTop: 12 },
  resultCard: {
    backgroundColor: COLORS.greenLight,
    borderRadius: 18,
    padding: 19,
    marginTop: 14,
  },
  resultError: {
    backgroundColor: COLORS.dangerBackground,
    borderRadius: 18,
    padding: 17,
    marginTop: 14,
  },
  resultTitle: { color: COLORS.red, fontSize: 15, fontWeight: "800" },
  resultStatus: { color: COLORS.green, fontSize: 27, fontWeight: "800", marginTop: 9 },
  articleCard: {
    flexDirection: "row",
    gap: 13,
    padding: 15,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  articleIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.articleIconBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  articleIconText: { color: COLORS.articleIcon, fontSize: 21 },
  articleContent: { flex: 1 },
  articleCategory: { color: COLORS.green, fontSize: 9, fontWeight: "800", letterSpacing: 0.8, marginBottom: 6 },
  partnerLogoCard: {
    overflow: "hidden",
    borderRadius: 16,
    backgroundColor: "#111111",
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 118,
    marginBottom: 16,
    justifyContent: "center",
  },
  partnerLogoTrack: { flexDirection: "row", alignItems: "center" },
  partnerLogo: {
    width: 720,
    height: 101.25,
  },
  tabBar: {
    minHeight: 67,
    paddingBottom: Platform.OS === "ios" ? 4 : 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tabSwipeHint: {
    height: 19,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 7,
  },
  tabSwipeHintText: {
    color: COLORS.tabMuted,
    fontSize: 9,
    fontWeight: "600",
  },
  tabSwipeArrow: {
    color: COLORS.green,
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 17,
  },
  tabBarContent: { flexDirection: "row", flexGrow: 1 },
  tabItem: {
    minWidth: 74,
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 2,
  },
  tabIcon: { color: COLORS.tabMuted, fontSize: 21, fontWeight: "700" },
  tabLabel: { color: COLORS.tabMuted, fontSize: 10, fontWeight: "600" },
  tabSelected: { color: COLORS.green },
  syncPanel: {
    padding: 15,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
  },
  syncPanelHeading: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  syncPanelTitle: { color: COLORS.ink, fontSize: 14, fontWeight: "800" },
  syncPanelText: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
  networkBadge: {
    overflow: "hidden",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 9,
    fontWeight: "800",
  },
  onlineBadge: { color: COLORS.green, backgroundColor: COLORS.greenLight },
  offlineBadge: { color: COLORS.amber, backgroundColor: COLORS.offlineBackground },
  syncActions: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12 },
  syncActionButton: { flex: 1 },
  logoutButton: { padding: 10 },
  recordTypeRow: { gap: 8, paddingBottom: 15 },
  recordTypeChip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  recordTypeChipActive: { backgroundColor: COLORS.button, borderColor: COLORS.button },
  recordTypeText: { color: COLORS.muted, fontSize: 12, fontWeight: "700" },
  recordTypeTextActive: { color: COLORS.buttonText },
  recordFiltersGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -4,
    marginBottom: 4,
  },
  recordFilterGroup: {
    width: "50%",
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  recordFilterGroupFull: { width: "100%" },
  recordFilterButton: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  recordFilterButtonActive: { borderColor: COLORS.button },
  recordFilterButtonText: { flex: 1, minWidth: 0 },
  recordFilterLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 3,
  },
  recordFilterValue: { color: COLORS.ink, fontSize: 12, fontWeight: "700" },
  recordFilterChevron: {
    color: COLORS.green,
    fontSize: 17,
    fontWeight: "800",
    marginLeft: 8,
  },
  recordFilterDropdown: {
    maxHeight: 190,
    marginTop: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    overflow: "hidden",
  },
  recordFilterOption: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  recordFilterOptionLast: { borderBottomWidth: 0 },
  recordFilterOptionSelected: { backgroundColor: COLORS.greenLight },
  recordFilterOptionText: { color: COLORS.ink, fontSize: 12 },
  recordFilterOptionTextSelected: { color: COLORS.green, fontWeight: "800" },
  recordsHeading: {
    alignItems: "stretch",
    gap: 8,
    marginBottom: 12,
  },
  addButton: { minHeight: 38, paddingHorizontal: 13 },
  recordToolbar: { flexDirection: "row", gap: 8 },
  toolbarButton: { flex: 1 },
  backToCategories: { alignSelf: "flex-start", paddingVertical: 4, marginBottom: 8 },
  recordCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 17,
    padding: 14,
    marginBottom: 10,
  },
  recordRowHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  recordState: { fontSize: 9, fontWeight: "700" },
  recordStateSynced: { color: COLORS.green },
  recordStatePending: { color: COLORS.amber },
  recordActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 20,
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  rowAction: { paddingVertical: 3, paddingHorizontal: 4 },
  deleteText: { color: COLORS.red, fontSize: 12, fontWeight: "700" },
  localPrivacyNote: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 12,
    marginBottom: 10,
  },
  formModalKeyboard: { flex: 1 },
  formModal: { flex: 1, backgroundColor: COLORS.background },
  formModalScroll: { flex: 1 },
  formModalHeader: {
    minHeight: 58,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  formModalTitle: { color: COLORS.ink, fontSize: 15, fontWeight: "800" },
  formModalContent: { padding: 20, paddingBottom: 35 },
  offlineHint: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.offlineBackground,
    marginBottom: 16,
  },
  offlineHintText: { color: COLORS.amber, fontSize: 12, fontWeight: "700" },
  formField: { marginBottom: 15 },
  computedField: {
    minHeight: 48,
    justifyContent: "center",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    backgroundColor: COLORS.greenLight,
  },
  computedFieldValue: { color: COLORS.green, fontSize: 13, fontWeight: "700" },
  dateInput: {
    minHeight: 49,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    backgroundColor: COLORS.inputBackground,
  },
  dateInputText: { color: COLORS.ink, fontSize: 14 },
  dateInputPlaceholder: { color: COLORS.placeholder },
  dateInputIcon: { color: COLORS.green, fontSize: 18 },
  datePickerPanel: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    padding: 10,
    marginBottom: 15,
  },
  datePickerDone: { alignSelf: "stretch", marginTop: 6 },
  parentHelp: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 7 },
  parentRetry: { alignSelf: "flex-start", paddingVertical: 6 },
  parentOptions: {
    overflow: "hidden",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    marginTop: 6,
  },
  parentOption: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  parentOptionName: { color: COLORS.ink, fontSize: 13, fontWeight: "700" },
  parentOptionMeta: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  choiceRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  choiceChip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  choiceChipSelected: { borderColor: COLORS.green, backgroundColor: COLORS.greenLight },
  choiceText: { color: COLORS.muted, fontSize: 12, fontWeight: "700" },
  choiceTextSelected: { color: COLORS.green },
  childOptions: { gap: 7 },
  childOption: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  multilineInput: { minHeight: 88, paddingTop: 12 },
  formSubmit: { marginTop: 8 },
  passwordLabel: { marginTop: 14 },
  loginSubmit: { marginTop: 17 },
  loginRoleChoices: { flexDirection: "row", gap: 10, marginBottom: 17 },
  loginRoleCard: {
    flex: 1,
    minHeight: 116,
    borderRadius: 15,
    padding: 13,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loginRoleCardSelected: {
    backgroundColor: COLORS.greenLight,
    borderColor: COLORS.green,
  },
  loginRoleIcon: { color: COLORS.green, fontSize: 20, fontWeight: "700" },
  loginRoleTitle: { color: COLORS.ink, fontSize: 14, fontWeight: "800", marginTop: 8 },
  loginRoleTitleSelected: { color: COLORS.green },
  loginRoleDetail: { color: COLORS.muted, fontSize: 10, lineHeight: 14, marginTop: 4 },
  loginModalBackdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(16,35,18,0.48)",
  },
  loginModalScroll: { flex: 1, width: "100%" },
  loginModalScrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 24,
  },
  loginSheet: {
    width: "92%",
    maxWidth: 440,
    borderRadius: 25,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(16,35,18,0.38)" },
  settingsSheet: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    backgroundColor: COLORS.background,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.handle,
    alignSelf: "center",
    marginBottom: 20,
  },
  loginClose: { alignSelf: "flex-end", paddingVertical: 8, paddingHorizontal: 2 },
  cancelButton: { marginTop: 9 },
  modalSheetScroll: { flex: 1 },
  modalSheetScrollContent: { flexGrow: 1, justifyContent: "flex-end" },
  articleModal: { flex: 1, backgroundColor: COLORS.background },
  articleModalHeader: { paddingHorizontal: 20, paddingVertical: 16 },
  articleModalContent: { paddingHorizontal: 22, paddingBottom: 32, paddingTop: 12 },
  articleTitle: { color: COLORS.ink, fontSize: 25, lineHeight: 32, fontWeight: "800", marginBottom: 8 },
  articleBody: { color: COLORS.ink, fontSize: 15, lineHeight: 25, marginTop: 25 },
  });
}
