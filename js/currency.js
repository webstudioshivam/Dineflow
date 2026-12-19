/* CaffCrew currency helper.
   Each restaurant picks ONE currency (Menu page -> Currency). It is saved in restaurants.currency
   (run supabase-currency-team-plans.sql once). Every admin page and the guest order page then show prices in it.
   Usage:  await dfLoadCurrency(restaurantId)  ->  dfSym()  /  dfMoney(1234.5)  /  dfMoney(99, 2)  */
(function () {
  // [code, symbol, name, locale]   (symbols ending in a space are text codes: "AED 300")
  var LIST = [
    ['INR', '₹', 'Indian Rupee', 'en-IN'], ['USD', '$', 'US Dollar', 'en-US'], ['EUR', '€', 'Euro', 'en-IE'], ['GBP', '£', 'British Pound', 'en-GB'],
    ['AED', 'AED ', 'UAE Dirham', 'en-AE'], ['SAR', 'SAR ', 'Saudi Riyal', 'en-SA'], ['QAR', 'QAR ', 'Qatari Riyal', 'en-US'], ['KWD', 'KWD ', 'Kuwaiti Dinar', 'en-US'],
    ['OMR', 'OMR ', 'Omani Rial', 'en-US'], ['BHD', 'BHD ', 'Bahraini Dinar', 'en-US'], ['PKR', 'Rs ', 'Pakistani Rupee', 'en-PK'], ['BDT', '৳', 'Bangladeshi Taka', 'en-BD'],
    ['NPR', 'Rs ', 'Nepali Rupee', 'en-NP'], ['LKR', 'Rs ', 'Sri Lankan Rupee', 'en-LK'], ['CAD', 'CA$', 'Canadian Dollar', 'en-CA'], ['AUD', 'A$', 'Australian Dollar', 'en-AU'],
    ['NZD', 'NZ$', 'New Zealand Dollar', 'en-NZ'], ['SGD', 'S$', 'Singapore Dollar', 'en-SG'], ['MYR', 'RM ', 'Malaysian Ringgit', 'en-MY'], ['THB', '฿', 'Thai Baht', 'th-TH'],
    ['IDR', 'Rp ', 'Indonesian Rupiah', 'id-ID'], ['PHP', '₱', 'Philippine Peso', 'en-PH'], ['JPY', '¥', 'Japanese Yen', 'ja-JP'], ['CNY', 'CN¥', 'Chinese Yuan', 'zh-CN'],
    ['KRW', '₩', 'South Korean Won', 'ko-KR'], ['ZAR', 'R ', 'South African Rand', 'en-ZA'], ['NGN', '₦', 'Nigerian Naira', 'en-NG'], ['KES', 'KSh ', 'Kenyan Shilling', 'en-KE'],
    ['EGP', 'E£', 'Egyptian Pound', 'en-EG'], ['TRY', '₺', 'Turkish Lira', 'tr-TR'], ['CHF', 'CHF ', 'Swiss Franc', 'de-CH'], ['BRL', 'R$', 'Brazilian Real', 'pt-BR'], ['MXN', 'MX$', 'Mexican Peso', 'es-MX']
  ];
  var cur = LIST[0];
  function find(code) { code = String(code || '').toUpperCase(); for (var i = 0; i < LIST.length; i++) if (LIST[i][0] === code) return LIST[i]; return null; }

  window.DF_CURRENCIES = LIST;
  window.dfSetCurrency = function (code) { cur = find(code) || LIST[0]; return cur[0]; };
  window.dfCurCode = function () { return cur[0]; };
  window.dfSym = function () { return cur[1]; };
  // dfMoney(1234.5)    -> "₹1,235"   (rounded, thousands separators: dashboards)
  // dfMoney(1234.5, 2) -> "₹1,234.50" (exact decimals: bills)
  window.dfMoney = function (n, dec) {
    n = Number(n) || 0; dec = dec || 0;
    var s = n.toLocaleString(cur[3], { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return cur[1] + s;
  };
  // Reads restaurants.currency. If the column does not exist yet (SQL not run) it quietly stays on INR.
  window.dfLoadCurrency = async function (restaurantId) {
    try {
      var r = await window.dfClient.from('restaurants').select('currency').eq('id', restaurantId).maybeSingle();
      if (r && r.data && r.data.currency) window.dfSetCurrency(r.data.currency);
    } catch (e) { /* column missing -> keep INR */ }
    return cur[0];
  };
})();
