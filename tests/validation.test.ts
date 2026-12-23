// اختبارات دوال التحقق من المدخلات ورسائلها العربية (lib/validation.ts)، ومنها شروط كلمة المرور.
import {
  MSG,
  isOwnPhotoPath,
  isUuid,
  validateAnalyzeFields,
  validateArea,
  validateAuthForm,
  validateConfirm,
  validateEmail,
  validateNewPassword,
  validateSigninPassword,
  validatePhoto,
  validateSunHours,
} from "@/lib/validation";

const USER = "11111111-1111-4111-8111-111111111111";
const FILE = "22222222-2222-4222-8222-222222222222";

describe("validateArea", () => {
  it.each([1, "25", 0.5, 10000])("يقبل %p", (v) => {
    expect(validateArea(v)).toBeNull();
  });

  it.each([
    [undefined, MSG.required],
    ["", MSG.required],
    ["   ", MSG.required],
    ["abc", MSG.areaNumber],
    [0, MSG.areaPositive],
    [-3, MSG.areaPositive],
    [10001, MSG.areaMax],
  ])("يرفض %p برسالة «%s»", (v, msg) => {
    expect(validateArea(v)).toBe(msg);
  });

  it("رسائل المساحة بالعربية", () => {
    expect(MSG.areaPositive).toBe("يجب أن تكون المساحة أكبر من صفر");
    expect(MSG.areaMax).toBe("يجب ألا تتجاوز المساحة 10,000 م²");
  });
});

describe("validateSunHours", () => {
  it.each([0, 6, "12", 24])("يقبل %p", (v) => {
    expect(validateSunHours(v)).toBeNull();
  });

  it.each([
    [null, MSG.required],
    ["ست", MSG.sunNumber],
    [-1, MSG.sunRange],
    [25, MSG.sunRange],
  ])("يرفض %p برسالة «%s»", (v, msg) => {
    expect(validateSunHours(v)).toBe(msg);
  });
});

describe("validateAnalyzeFields", () => {
  const valid = { cityId: 1, spaceType: "roof", area: 25, sunHours: 6, watering: "weekly" };

  it("لا يعيد أخطاء للقيم الصحيحة", () => {
    expect(validateAnalyzeFields(valid)).toEqual({});
  });

  it("يعيد خطأً عربيًا لكل حقل فارغ", () => {
    expect(
      validateAnalyzeFields({ cityId: "", spaceType: "", area: "", sunHours: "", watering: "" }),
    ).toEqual({
      cityId: MSG.city,
      spaceType: "اختر نوع المساحة",
      area: "هذا الحقل مطلوب",
      sunHours: "هذا الحقل مطلوب",
      watering: "اختر مدى توفر السقي",
    });
  });

  it("يرفض القيم خارج القوائم المسموحة", () => {
    const errors = validateAnalyzeFields({
      ...valid,
      cityId: "1.5",
      spaceType: "garage",
      watering: "hourly",
    });
    expect(errors).toEqual({ cityId: MSG.city, spaceType: MSG.spaceType, watering: MSG.watering });
  });
});

describe("validatePhoto", () => {
  it.each(["image/jpeg", "image/png", "image/webp"])("يقبل %s", (type) => {
    expect(validatePhoto({ type, size: 1024 })).toBeNull();
  });

  it("يطلب صورة عند غيابها أو كونها فارغة", () => {
    expect(validatePhoto(null)).toBe(MSG.photoRequired);
    expect(validatePhoto({ type: "image/png", size: 0 })).toBe("أرفق صورة للمكان");
  });

  it("يرفض الصيغ غير المدعومة", () => {
    expect(validatePhoto({ type: "image/gif", size: 1024 })).toBe(
      "صيغة الصورة غير مدعومة، استخدم JPG أو PNG أو WEBP",
    );
  });

  it("يرفض الصور الأكبر من 5 ميغابايت", () => {
    expect(validatePhoto({ type: "image/jpeg", size: 5 * 1024 * 1024 + 1 })).toBe(MSG.photoSize);
    expect(validatePhoto({ type: "image/jpeg", size: 5 * 1024 * 1024 })).toBeNull();
  });
});

describe("validateEmail", () => {
  it("يقبل بريدًا صحيحًا", () => {
    expect(validateEmail("user@example.com")).toBeNull();
    expect(validateEmail("  user@example.com ")).toBeNull();
  });

  it("فارغ ← «أدخل بريدك الإلكتروني»", () => {
    expect(validateEmail("")).toBe("أدخل بريدك الإلكتروني");
    expect(validateEmail("   ")).toBe("أدخل بريدك الإلكتروني");
  });

  it.each(["test1@", "user@example", "user example.com", "@example.com"])(
    "صيغة خاطئة (%p) ← رسالة الصيغة مع مثال",
    (v) => {
      expect(validateEmail(v)).toBe("أدخل بريدًا إلكترونيًا صحيحًا، مثل name@example.com");
    },
  );
});

describe("validateSigninPassword (تسجيل الدخول)", () => {
  it("فارغة ← «أدخل كلمة المرور»", () => {
    expect(validateSigninPassword("")).toBe("أدخل كلمة المرور");
  });

  it.each(["123", "12345678", "abcdefgh", "غرس"])("لا يشترط طولًا أو محتوى (%p) للحسابات القديمة", (v) => {
    expect(validateSigninPassword(v)).toBeNull();
  });
});

describe("validateNewPassword (حساب جديد)", () => {
  it.each(["Ghars2026", "abc12345", "1234567a", "ABCD1234!", "ghars 2026"])("يقبل %p", (v) => {
    expect(validateNewPassword(v)).toBeNull();
  });

  it.each([
    ["فارغة", "", "أدخل كلمة المرور"],
    ["أقل من 8", "abc12", "كلمة المرور يجب أن تكون 8 أحرف أو أكثر"],
    ["7 أحرف", "abcd123", "كلمة المرور يجب أن تكون 8 أحرف أو أكثر"],
    ["أرقام فقط", "12345678", "أضف حرفًا واحدًا على الأقل إلى كلمة المرور"],
    ["رموز وأرقام", "1234!@#$", "أضف حرفًا واحدًا على الأقل إلى كلمة المرور"],
    ["حروف عربية وأرقام", "غرس12345", "أضف حرفًا واحدًا على الأقل إلى كلمة المرور"],
    ["حروف فقط", "abcdefgh", "أضف رقمًا واحدًا على الأقل إلى كلمة المرور"],
  ])("%s ← رسالتها", (_label, v, msg) => {
    expect(validateNewPassword(v)).toBe(msg);
  });

  it("رسالة واحدة بالترتيب: الطول قبل المحتوى", () => {
    expect(validateNewPassword("1234")).toBe(MSG.passwordShort);
    expect(validateNewPassword("abcd")).toBe(MSG.passwordShort);
  });
});

describe("validateConfirm", () => {
  it("فارغة ← «أعد كتابة كلمة المرور»", () => {
    expect(validateConfirm("", "Ghars2026")).toBe("أعد كتابة كلمة المرور");
  });

  it("غير مطابقة ← «كلمتا المرور غير متطابقتين»", () => {
    expect(validateConfirm("Ghars2027", "Ghars2026")).toBe("كلمتا المرور غير متطابقتين");
  });

  it("مطابقة ← لا خطأ", () => {
    expect(validateConfirm("Ghars2026", "Ghars2026")).toBeNull();
  });
});

describe("validateAuthForm", () => {
  const good = { email: "user@example.com", password: "Ghars2026", confirm: "Ghars2026" };

  it("حساب جديد صحيح بلا أخطاء", () => {
    expect(validateAuthForm("signup", good)).toEqual({});
  });

  it("حساب جديد فارغ: رسالة لكل خانة", () => {
    expect(validateAuthForm("signup", { email: "", password: "", confirm: "" })).toEqual({
      email: MSG.emailRequired,
      password: MSG.passwordRequired,
      confirm: MSG.confirmRequired,
    });
  });

  it("حساب جديد: عدم التطابق يظهر في خانة التأكيد فقط", () => {
    expect(validateAuthForm("signup", { ...good, confirm: "Ghars2027" })).toEqual({
      confirm: MSG.passwordMatch,
    });
  });

  it("الدخول لا يتحقق من خانة التأكيد ولا من قوة كلمة المرور", () => {
    expect(validateAuthForm("signin", { email: "user@example.com", password: "123", confirm: "" })).toEqual(
      {},
    );
    expect(validateAuthForm("signin", { email: "user@", password: "", confirm: "" })).toEqual({
      email: MSG.email,
      password: MSG.passwordRequired,
    });
  });
});

describe("isUuid وisOwnPhotoPath", () => {
  it("يميّز المعرّفات الصحيحة", () => {
    expect(isUuid(USER)).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
    expect(isUuid(42)).toBe(false);
  });

  it("يقبل المسار داخل مجلد المستخدم فقط", () => {
    expect(isOwnPhotoPath(`${USER}/${FILE}.jpg`, USER)).toBe(true);
    expect(isOwnPhotoPath(`${FILE}/${FILE}.jpg`, USER)).toBe(false);
    expect(isOwnPhotoPath(`${USER}/${FILE}.gif`, USER)).toBe(false);
    expect(isOwnPhotoPath(`${USER}/../${FILE}.jpg`, USER)).toBe(false);
    expect(isOwnPhotoPath(undefined, USER)).toBe(false);
  });
});
