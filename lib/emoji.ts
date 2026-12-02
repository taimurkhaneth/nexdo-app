// Picks a friendly emoji for products that don't have a photo yet.
// Order matters: more specific words come first.
const RULES: [RegExp, string][] = [
  [/prescription|medicine/i, "💊"], [/paracetamol|tablet|antacid/i, "💊"], [/syrup/i, "🧪"],
  [/vitamin/i, "💊"], [/ors\b/i, "💧"], [/bandage|plaster/i, "🩹"], [/first aid/i, "🩺"], [/antiseptic|cream\b.*tube/i, "🧴"],
  [/cupcake|muffin/i, "🧁"], [/customi[sz]ed cake|cake/i, "🎂"], [/pastr/i, "🥐"], [/bun/i, "🥯"], [/bread|loaf/i, "🍞"],
  [/cookie|biscuit|wafer/i, "🍪"], [/rusk/i, "🥖"], [/chocolate/i, "🍫"], [/candy/i, "🍬"], [/chips/i, "🥔"], [/nimko/i, "🥜"],
  [/nugget/i, "🍗"], [/paratha/i, "🫓"], [/chicken/i, "🍗"], [/beef|mutton/i, "🥩"], [/fish/i, "🐟"], [/egg/i, "🥚"],
  [/milk/i, "🥛"], [/yogurt|dahi/i, "🥣"], [/butter|ghee/i, "🧈"], [/cheese/i, "🧀"], [/cream/i, "🥛"],
  [/potato/i, "🥔"], [/onion/i, "🧅"], [/tomato|ketchup/i, "🍅"], [/banana/i, "🍌"], [/fruit/i, "🍎"], [/chilli/i, "🌶️"],
  [/rice|kheer/i, "🍚"], [/atta|maida|flour/i, "🌾"], [/daal|chana|beans/i, "🫘"], [/oil/i, "🫗"], [/sugar/i, "🍬"], [/salt/i, "🧂"],
  [/spaghetti|macaroni|pasta/i, "🍝"], [/noodle/i, "🍜"], [/almond/i, "🌰"], [/date|khajoor/i, "🌴"], [/custard/i, "🍮"],
  [/jam/i, "🍓"], [/green tea|black tea|\btea\b/i, "🍵"], [/coffee/i, "☕"], [/water/i, "💧"], [/energy/i, "⚡"],
  [/juice|tang/i, "🧃"], [/rooh afza/i, "🌹"], [/cola|soda/i, "🥤"],
  [/diaper/i, "🧷"], [/feeding bottle|formula/i, "🍼"], [/cereal/i, "🥣"], [/wipes/i, "🧻"], [/lotion|body wash|face wash/i, "🧴"],
  [/shampoo|conditioner|hair oil/i, "🧴"], [/soap|dishwash/i, "🧼"], [/toothbrush|toothpaste/i, "🪥"], [/deodorant/i, "✨"],
  [/pads|sanitary/i, "🌸"], [/washing powder|laundry/i, "🧺"], [/cleaner/i, "🧽"], [/tissue|kitchen roll/i, "🧻"],
  [/plates|disposable/i, "🍽️"], [/garbage/i, "🗑️"], [/wiper/i, "🧹"], [/brush/i, "🪥"], [/cat|dog|pet/i, "🐾"],
];

export function productEmoji(name: string, fallback: string) {
  for (const [re, e] of RULES) if (re.test(name)) return e;
  return fallback;
}
