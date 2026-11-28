import { createContext, useContext } from 'react'
import type { Lang } from './telegram'

const ru = {
  search: 'Поиск товаров',
  allCategories: 'Все',
  empty: 'Ничего не найдено',
  loadMore: 'Показать ещё',
  retry: 'Повторить',
  loading: 'Загрузка…',
  inStock: 'В наличии: {n}',
  outOfStock: 'Нет в наличии',
  priceFrom: 'от {price}',
  currency: 'сум',
  chooseVariant: 'Выберите вариант',
  addToCart: 'В корзину',
  inCart: 'В корзине: {n}',
  toCart: 'Корзина',
  cart: 'Корзина',
  cartEmpty: 'Корзина пуста',
  toCatalog: 'В каталог',
  total: 'Итого',
  totalNote: 'Окончательную цену и наличие подтверждает магазин',
  remove: 'Убрать',
  yourData: 'Ваши данные',
  fullName: 'ФИО',
  phone: 'Телефон',
  region: 'Область',
  regionPick: 'Выберите область',
  district: 'Район',
  comment: 'Комментарий (необязательно)',
  submit: 'Отправить заявку',
  sending: 'Отправляем…',
  fillAll: 'Заполните все обязательные поля',
  badPhone: 'Телефон в формате +998 90 123 45 67',
  doneTitle: 'Заявка №{n} отправлена',
  doneText: 'Магазин свяжется с вами по телефону. Оплата — в магазине.',
  done: 'Готово',
  noTelegram: 'Откройте магазин из Telegram',
  noTelegramText: 'Эта страница работает только внутри Telegram-бота магазина.',
  unavailable: 'Магазин временно недоступен',
  notFound: 'Не найдено',
  tooMany: 'У вас уже есть заявки, которые ждут ответа магазина. Дождитесь ответа.',
  tooFast: 'Слишком много запросов. Попробуйте через минуту.',
  itemsGone: 'Некоторые товары больше недоступны. Они убраны из корзины — проверьте и отправьте снова.',
  networkError: 'Нет связи с сервером',
  genericError: 'Что-то пошло не так',
  brand: 'Бренд',
  modeBuy: 'Купить',
  modeRent: 'Аренда',
  rentFrom: 'С',
  rentTo: 'По',
  rentDays: '{n} дн.',
  rentPickDates: 'Выберите даты, чтобы увидеть цену и наличие',
  rentResetNote: 'При смене дат корзина аренды очистится',
  rentPerDay: '{price} / день',
  rentPriceFrom: 'от {price}',
  rentForPeriod: 'за {n} дн.',
  rentAvailable: 'Свободно: {n}',
  rentBusy: 'Занято на эти даты',
  rentCart: 'Корзина аренды',
  rentPeriod: 'Период аренды',
  rentTotalNote: 'Окончательно подтверждает салон. Предоплата и залог — в салоне при выдаче.',
  rentDoneTitle: 'Заявка на аренду №{n} отправлена',
  rentDoneText: 'Салон свяжется с вами по телефону и подтвердит бронь. Предоплата и залог — при выдаче в салоне.',
  badPeriod: 'Выберите правильные даты: начало не раньше сегодня, не более 30 дней',
  chooseDatesFirst: 'Сначала выберите даты',
}

type Dict = typeof ru

const uz: Dict = {
  search: 'Mahsulot qidirish',
  allCategories: 'Hammasi',
  empty: 'Hech narsa topilmadi',
  loadMore: "Yana ko'rsatish",
  retry: 'Qayta urinish',
  loading: 'Yuklanmoqda…',
  inStock: 'Mavjud: {n}',
  outOfStock: 'Mavjud emas',
  priceFrom: '{price} dan',
  currency: "so'm",
  chooseVariant: 'Variantni tanlang',
  addToCart: 'Savatga',
  inCart: 'Savatda: {n}',
  toCart: 'Savat',
  cart: 'Savat',
  cartEmpty: "Savat bo'sh",
  toCatalog: 'Katalogga',
  total: 'Jami',
  totalNote: "Yakuniy narx va mavjudlikni do'kon tasdiqlaydi",
  remove: "O'chirish",
  yourData: "Ma'lumotlaringiz",
  fullName: 'F.I.Sh.',
  phone: 'Telefon',
  region: 'Viloyat',
  regionPick: 'Viloyatni tanlang',
  district: 'Tuman',
  comment: 'Izoh (ixtiyoriy)',
  submit: "So'rov yuborish",
  sending: 'Yuborilmoqda…',
  fillAll: "Barcha majburiy maydonlarni to'ldiring",
  badPhone: 'Telefon formati: +998 90 123 45 67',
  doneTitle: "№{n} so'rov yuborildi",
  doneText: "Do'kon siz bilan telefon orqali bog'lanadi. To'lov — do'konda.",
  done: 'Tayyor',
  noTelegram: "Do'konni Telegram orqali oching",
  noTelegramText: "Bu sahifa faqat do'konning Telegram boti ichida ishlaydi.",
  unavailable: "Do'kon vaqtincha ishlamayapti",
  notFound: 'Topilmadi',
  tooMany: "Do'kon javobini kutayotgan so'rovlaringiz bor. Javobni kuting.",
  tooFast: "Juda ko'p so'rov. Bir daqiqadan keyin urinib ko'ring.",
  itemsGone: "Ba'zi mahsulotlar endi mavjud emas. Ular savatdan olib tashlandi — tekshirib, qayta yuboring.",
  networkError: 'Serverga ulanib bo‘lmadi',
  genericError: "Nimadir noto'g'ri ketdi",
  brand: 'Brend',
  modeBuy: 'Sotib olish',
  modeRent: 'Ijara',
  rentFrom: 'Dan',
  rentTo: 'Gacha',
  rentDays: '{n} kun',
  rentPickDates: "Narx va mavjudlikni ko'rish uchun sanalarni tanlang",
  rentResetNote: "Sanalarni o'zgartirsangiz, ijara savati tozalanadi",
  rentPerDay: '{price} / kun',
  rentPriceFrom: '{price} dan',
  rentForPeriod: '{n} kun uchun',
  rentAvailable: "Bo'sh: {n}",
  rentBusy: 'Bu sanalarda band',
  rentCart: 'Ijara savati',
  rentPeriod: 'Ijara muddati',
  rentTotalNote: "Yakuniy tasdiqni salon beradi. Oldindan to'lov va garov — topshirishda salonda.",
  rentDoneTitle: "№{n} ijara so'rovi yuborildi",
  rentDoneText: "Salon siz bilan telefon orqali bog'lanib, bronni tasdiqlaydi. Oldindan to'lov va garov — topshirishda salonda.",
  badPeriod: "Sanalarni to'g'ri tanlang: boshlanishi bugundan oldin emas, 30 kundan oshmasin",
  chooseDatesFirst: 'Avval sanalarni tanlang',
}

const dicts: Record<Lang, Dict> = { ru, uz }

export type TKey = keyof Dict
export type TFn = (key: TKey, params?: Record<string, string | number>) => string

export function makeT(lang: Lang): TFn {
  return (key, params) => {
    let s = dicts[lang][key]
    if (params) for (const [k, v] of Object.entries(params)) s = s.replace(`{${k}}`, String(v))
    return s
  }
}

export const LangContext = createContext<Lang>('ru')

export function useLang(): Lang {
  return useContext(LangContext)
}

export function useT(): TFn {
  return makeT(useLang())
}

/** Name of a dictionary entry in the customer's language (ru is the base). */
export function localName(lang: Lang, ru: string, uz: string | null): string {
  return lang === 'uz' && uz ? uz : ru
}
