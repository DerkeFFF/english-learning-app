/**
 * Явный маппинг «слово словаря → 3D-иконка Microsoft Fluent Emoji».
 * Сгенерировано из WORDS_STAGE_1..3: каждому из 296 слов ядра сопоставлен
 * конкретный WebP-ассет из public/emoji3d (стиль 3D, как в стиле Apple / Microsoft 3D Fluent).
 * Ключ — id слова (wordId), значение — имя файла без расширения.
 *
 * Для своих слов (которых нет в маппинге) используется emoji3dFile(word.emoji),
 * а если и там ничего нет — 3D-иконка раскрытой книги, но никогда системный эмодзи.
 */
import type { Word } from '../types';
import { emoji3dFile } from './emoji3d';

/** Иконка-заглушка для слов без маппинга: объёмная раскрытая книга (Fluent 3D 📖). */
export const FALLBACK_3D_ICON = '1f4d6';

export const WORD_3D_ICONS: Record<string, string> = {
  // ── basics ─────────────────────────────────────────────
  'hello': '1f44b', // hello — привет, здравствуйте
  'goodbye': '1f44b', // goodbye — до свидания
  'please': '1f64f', // please — пожалуйста (просьба)
  'thank-you': '1f49b', // thank you — спасибо
  'sorry': '1f614', // sorry — извините, жаль
  'yes': '2705', // yes — да
  'no': '274c', // no — нет
  'friend': '1f91d', // friend — друг, подруга
  'name': '1f3f7-fe0f', // name — имя
  'water': '1f4a7', // water — вода
  'good': '1f44d', // good — хороший
  'bad': '1f44e', // bad — плохой
  'big': '1f418', // big — большой
  'small': '1f42d', // small — маленький
  // ── people ─────────────────────────────────────────────
  'mother': '1f469', // mother — мама, мать
  'father': '1f468', // father — папа, отец
  'sister': '1f467', // sister — сестра
  'brother': '1f466', // brother — брат
  'family': '1f468-200d-1f469-200d-1f467-200d-1f466', // family — семья
  'child': '1f9d2', // child — ребёнок
  'teacher': '1f469-200d-1f3eb', // teacher — учитель
  'doctor': '1f468-200d-2695-fe0f', // doctor — врач
  'man': '1f9d4', // man — мужчина
  'woman': '1f469', // woman — женщина
  'boy': '1f466', // boy — мальчик
  'girl': '1f467', // girl — девочка
  // ── food ─────────────────────────────────────────────
  'apple': '1f34e', // apple — яблоко
  'bread': '1f35e', // bread — хлеб
  'milk': '1f95b', // milk — молоко
  'coffee': '2615', // coffee — кофе
  'tea': '1f375', // tea — чай
  'egg': '1f95a', // egg — яйцо
  'cheese': '1f9c0', // cheese — сыр
  'rice': '1f35a', // rice — рис
  'meat': '1f969', // meat — мясо
  'fish': '1f41f', // fish — рыба
  'fruit': '1f347', // fruit — фрукты
  'vegetable': '1f966', // vegetable — овощ
  'breakfast': '1f963', // breakfast — завтрак
  'hungry': '1f60b', // hungry — голодный
  'thirsty': '1f964', // thirsty — испытывающий жажду
  // ── home ─────────────────────────────────────────────
  'house': '1f3e0', // house — дом
  'room': '1f6cb-fe0f', // room — комната
  'door': '1f6aa', // door — дверь
  'window': '1fa9f', // window — окно
  'table': '1f37d-fe0f', // table — стол
  'chair': '1f6cb-fe0f', // chair — стул
  'bed': '1f6cf-fe0f', // bed — кровать
  'kitchen': '1f373', // kitchen — кухня
  'book': '1f4da', // book — книга
  'phone': '1f4f1', // phone — телефон
  'key': '1f511', // key — ключ
  'bag': '1f45c', // bag — сумка
  'furniture': '1f6cb-fe0f', // furniture — мебель
  'comfortable': '1f60c', // comfortable — удобный, уютный
  'neighbour': '1f3d8-fe0f', // neighbour — сосед
  'tidy': '1f9f9', // tidy — аккуратный, опрятный
  // ── city ─────────────────────────────────────────────
  'city': '1f3d9-fe0f', // city — город
  'street': '1f6e3-fe0f', // street — улица
  'car': '1f697', // car — машина
  'bus': '1f68c', // bus — автобус
  'train': '1f686', // train — поезд
  'station': '1f689', // station — станция, вокзал
  'shop': '1f6cd-fe0f', // shop — магазин
  'hospital': '1f3e5', // hospital — больница
  'park': '1f333', // park — парк
  'ticket': '1f3ab', // ticket — билет
  'road': '1f6e3-fe0f', // road — дорога
  'map': '1f5fa-fe0f', // map — карта
  'crowded': '1f3df-fe0f', // crowded — переполненный, людный
  'direction': '1f9ed', // direction — направление
  'traffic': '1f6a6', // traffic — дорожное движение, пробки
  'subway': '1f687', // subway — метро
  'arrive': '1f6ec', // arrive — прибывать
  // ── verbs ─────────────────────────────────────────────
  'go': '1f6b6', // go — идти, ехать
  'come': '1f6aa', // come — приходить
  'eat': '1f37d-fe0f', // eat — есть, кушать
  'drink': '1f964', // drink — пить
  'sleep': '1f634', // sleep — спать
  'work': '1f9d1-200d-1f4bc', // work — работать
  'study': '1f4d6', // study — учиться, изучать
  'read': '1f4d6', // read — читать
  'write': '270d-fe0f', // write — писать
  'speak': '1f9d1-200d-1f3a4', // speak — говорить
  'listen': '1f442', // listen — слушать
  'see': '1f440', // see — видеть
  'like': '2764-fe0f', // like — нравиться, любить
  'want': '1f64b', // want — хотеть
  'help': '1f932', // help — помогать
  'buy': '1f6d2', // buy — покупать
  'choose': '1f914', // choose — выбирать
  'remember': '1f9e0', // remember — помнить, запоминать
  'forget': '1f4ad', // forget — забывать
  'borrow': '1f91d', // borrow — брать взаймы
  'lend': '1faf4', // lend — давать взаймы
  'explain': '1f4a1', // explain — объяснять
  // ── routine ─────────────────────────────────────────────
  'day': '1f4c5', // day — день
  'week': '1f5d3-fe0f', // week — неделя
  'month': '1f4c6', // month — месяц
  'year': '1f389', // year — год
  'morning': '1f305', // morning — утро
  'evening': '1f307', // evening — вечер
  'today': '1f4cd', // today — сегодня
  'tomorrow': '23ed-fe0f', // tomorrow — завтра
  'yesterday': '23ee-fe0f', // yesterday — вчера
  'always': '267e-fe0f', // always — всегда
  'usually': '1f504', // usually — обычно
  'sometimes': '1f324-fe0f', // sometimes — иногда
  'never': '1f6ab', // never — никогда
  'early': '1f413', // early — рано, ранний
  'late': '1f989', // late — поздно, поздний
  'get-up': '23f0', // get up — вставать с постели
  'wake-up': '1f31e', // wake up — просыпаться, будить
  // ── nature ─────────────────────────────────────────────
  'sun': '2600-fe0f', // sun — солнце
  'rain': '1f327-fe0f', // rain — дождь
  'snow': '2744-fe0f', // snow — снег
  'wind': '1f4a8', // wind — ветер
  'tree': '1f333', // tree — дерево
  'flower': '1f338', // flower — цветок
  'dog': '1f436', // dog — собака
  'cat': '1f431', // cat — кошка, кот
  'bird': '1f426', // bird — птица
  'sea': '1f30a', // sea — море
  'sky': '1f324-fe0f', // sky — небо
  'star': '2b50', // star — звезда
  'mountain': '26f0-fe0f', // mountain — гора
  'weather': '1f326-fe0f', // weather — погода
  'hot': '1f525', // hot — горячий, жаркий
  'cold': '1f976', // cold — холодный
  'beautiful': '1f33a', // beautiful — красивый
  'dangerous': '26a0-fe0f', // dangerous — опасный
  // ── work ─────────────────────────────────────────────
  'career': '1f4c8', // career — карьера
  'employee': '1f9d1-200d-1f4bc', // employee — сотрудник, работник
  'employer': '1f3e2', // employer — работодатель
  'interview': '1f3a4', // interview — собеседование; интервью
  'salary': '1f4b3', // salary — зарплата, оклад
  'deadline': '23f3', // deadline — крайний срок
  'meeting': '1f9d1-200d-1f91d-200d-1f9d1', // meeting — встреча, совещание
  'skill': '1f6e0-fe0f', // skill — навык, умение
  'experience': '1f9ed', // experience — опыт
  'promotion': '1f973', // promotion — повышение в должности
  'colleague': '1f91d', // colleague — коллега
  'apply': '1f4e8', // apply — подавать заявку; применять
  'achieve': '1f3c6', // achieve — достигать
  'responsible': '1f3af', // responsible — ответственный
  // ── travel ─────────────────────────────────────────────
  'journey': '1f9f3', // journey — путешествие, поездка
  'destination': '1f4cd', // destination — пункт назначения
  'accommodation': '1f3e8', // accommodation — жильё, размещение
  'abroad': '1f30d', // abroad — за границей, за рубеж
  'luggage': '1f9f3', // luggage — багаж
  'delay': '23f1-fe0f', // delay — задержка; задерживать
  'explore': '1f9ed', // explore — исследовать, знакомиться
  'culture': '1f5bc-fe0f', // culture — культура
  'tradition': '1fa94', // tradition — традиция
  'souvenir': '1f381', // souvenir — сувенир
  'sightseeing': '1f4f8', // sightseeing — осмотр достопримечательностей
  'breathtaking': '1f60d', // breathtaking — захватывающий дух
  // ── feelings ─────────────────────────────────────────────
  'confident': '1f60e', // confident — уверенный в себе
  'anxious': '1f61f', // anxious — тревожный, беспокойный
  'grateful': '1f64f', // grateful — благодарный
  'curious': '1f50d', // curious — любопытный, пытливый
  'patient': '1f9d8', // patient — терпеливый
  'stubborn': '1f410', // stubborn — упрямый
  'reliable': '1f6e1-fe0f', // reliable — надёжный
  'ambitious': '1f680', // ambitious — амбициозный, целеустремлённый
  'overwhelmed': '1f30a', // overwhelmed — перегруженный, подавленный
  'disappointed': '1f61e', // disappointed — разочарованный
  'empathy': '1f49e', // empathy — эмпатия, сопереживание
  'attitude': '1f9e0', // attitude — отношение, установка
  // ── phrasal ─────────────────────────────────────────────
  'give-up': '1f937', // give up — сдаваться, бросать
  'figure-out': '1f9e9', // figure out — понять, разобраться
  'carry-out': '1f52c', // carry out — проводить, выполнять
  'come-up-with': '1f4a1', // come up with — придумать, предложить
  'look-forward-to': '1f31f', // look forward to — с нетерпением ждать
  'put-off': '23f0', // put off — откладывать
  'turn-down': '1f645', // turn down — отклонять; убавить
  'bring-up': '1f4a1', // bring up — воспитывать; поднимать тему
  'run-out-of': '1faab', // run out of — заканчиваться, исчерпать запас
  'get-along-with': '1f917', // get along with — ладить с кем-либо
  'keep-up-with': '1f3c3', // keep up with — успевать за, не отставать
  'point-out': '1f449', // point out — указывать, обращать внимание
  'take-over': '1f3e2', // take over — перенимать, брать под контроль
  'look-up': '1f4d6', // look up — искать (информацию) в справочнике
  'set-up': '2699-fe0f', // set up — основать, организовать, настроить
  'break-down': '1f527', // break down — ломаться; не выдерживать; разбирать
  // ── idioms ─────────────────────────────────────────────
  'break-the-ice': '1f9ca', // break the ice — растопить лёд, начать разговор
  'hit-the-books': '1f4da', // hit the books — засесть за учёбу
  'piece-of-cake': '1f370', // piece of cake — проще простого
  'once-in-a-blue-moon': '1f315', // once in a blue moon — очень редко, раз в сто лет
  'under-the-weather': '1f912', // under the weather — неважно себя чувствовать
  'cost-an-arm-and-a-leg': '1f4b8', // cost an arm and a leg — стоить очень дорого
  'let-the-cat-out-of-the-bag': '1f408', // let the cat out of the bag — проболтаться, выдать секрет
  'on-the-same-page': '1f4c4', // on the same page — на одной волне, понимать друг друга одинаково
  'bite-the-bullet': '1f62c', // bite the bullet — сцепить зубы и сделать неприятное
  'cut-corners': '2702-fe0f', // cut corners — халтурить, экономить на важном
  'call-it-a-day': '1f307', // call it a day — закруглиться, закончить на сегодня
  'get-the-hang-of': '1f3af', // get the hang of — освоиться, научиться делать что-то
  // ── society ─────────────────────────────────────────────
  'innovation': '1f4a1', // innovation — инновация, нововведение
  'sustainable': '1f331', // sustainable — устойчивый, экологичный
  'inequality': '2696-fe0f', // inequality — неравенство
  'privacy': '1f512', // privacy — конфиденциальность, частная жизнь
  'artificial-intelligence': '1f916', // artificial intelligence — искусственный интеллект
  'algorithm': '1f9ee', // algorithm — алгоритм
  'globalization': '1f310', // globalization — глобализация
  'consumer': '1f6d2', // consumer — потребитель
  'media': '1f4fa', // media — СМИ, медиа
  'trend': '1f4ca', // trend — тенденция, тренд
  'impact': '1f4a5', // impact — влияние, воздействие
  'urban': '1f3d9-fe0f', // urban — городской
  'digital': '1f4bb', // digital — цифровой
  'breakthrough': '1f680', // breakthrough — прорыв, крупное достижение
  'misleading': '1f3ad', // misleading — вводящий в заблуждение
  // ── awl1 ─────────────────────────────────────────────
  'analyse': '1f50e', // analyse — анализировать, разбирать
  'approach': '1f9ed', // approach — подход; приближаться
  'concept': '1f4ad', // concept — концепция, понятие
  'context': '1f5bc-fe0f', // context — контекст, обстановка
  'data': '1f4ca', // data — данные
  'derive': '1f9ea', // derive — получать, выводить (из)
  'establish': '1f3db-fe0f', // establish — устанавливать, доказывать
  'evaluate': '2696-fe0f', // evaluate — оценивать, анализировать
  'indicate': '1f4c8', // indicate — указывать, свидетельствовать
  'interpret': '1f9e0', // interpret — интерпретировать, толковать
  'issue': '2757', // issue — проблема, вопрос; выпускать
  'method': '1f9f0', // method — метод, способ
  'principle': '1f4d0', // principle — принцип
  'significant': '1f4cc', // significant — значительный, существенный
  'variable': '1f39a-fe0f', // variable — переменная; изменчивый
  'framework': '1f3d7-fe0f', // framework — структура, концептуальная основа
  // ── awl2 ─────────────────────────────────────────────
  'hypothesis': '1f52c', // hypothesis — гипотеза
  'empirical': '1f4cb', // empirical — эмпирический, основанный на опыте
  'methodology': '1f5c2-fe0f', // methodology — методология
  'correlation': '1f517', // correlation — корреляция, взаимосвязь
  'implication': '1f9e9', // implication — последствие, значение; подтекст
  'constraint': '26d3-fe0f', // constraint — ограничение
  'phenomenon': '1f32a-fe0f', // phenomenon — явление, феномен
  'paradigm': '1f504', // paradigm — парадигма, модель мышления
  'subsidy': '1f4b5', // subsidy — субсидия, дотация
  'legislation': '2696-fe0f', // legislation — законодательство
  'demographic': '1f46a', // demographic — демографический; группа населения
  'ethical': '1f9ed', // ethical — этический, нравственный
  'feasible': '2705', // feasible — осуществимый, выполнимый
  'coherent': '1f9f5', // coherent — связный, последовательный
  'comprehensive': '1f4da', // comprehensive — всесторонний, полный
  'consequently': '27a1-fe0f', // consequently — следовательно, в результате
  // ── writing ─────────────────────────────────────────────
  'furthermore': '2728', // furthermore — более того, кроме того
  'nevertheless': '2194-fe0f', // nevertheless — тем не менее, однако
  'whereas': '2696-fe0f', // whereas — тогда как, в то время как
  'moreover': '2728', // moreover — более того, к тому же
  'therefore': '27a1-fe0f', // therefore — следовательно, поэтому
  'admittedly': '1f91d', // admittedly — признаться, надо признать
  'in-contrast': '1f504', // in contrast — напротив, в противоположность
  'for-instance': '1f4cc', // for instance — например, к примеру
  'albeit': '1f317', // albeit — хотя, пусть даже
  'notwithstanding': '1f9f1', // notwithstanding — несмотря на, однако
  'predominantly': '1f4ca', // predominantly — преимущественно, главным образом
  'subsequently': '23ed-fe0f', // subsequently — впоследствии, затем
  'accordingly': '1f3af', // accordingly — соответственно, поэтому
  'hence': '27a1-fe0f', // hence — следовательно, отсюда
  'likewise': '1fa9e', // likewise — аналогично, таким же образом
  'conversely': '1f501', // conversely — и наоборот, напротив
  // ── speaking ─────────────────────────────────────────────
  'id-argue-that': '1f4ac', // I’d argue that — я бы утверждал, что
  'from-my-perspective': '1f52d', // From my perspective — с моей точки зрения
  'its-worth-noting-that': '1f4dd', // It’s worth noting that — стоит отметить, что
  'to-put-it-another-way': '1f501', // To put it another way — иными словами
  'thats-a-fair-point': '1f91d', // That’s a fair point — справедливое замечание
  'i-couldnt-agree-more': '1f64c', // I couldn’t agree more — полностью согласен
  'in-terms-of': '1f4d0', // In terms of — с точки зрения, что касается
  'when-it-comes-to': '1f3af', // When it comes to — когда речь заходит о
  'as-far-as-im-concerned': '1f64b', // As far as I’m concerned — насколько я могу судить, что касается меня
  'let-me-elaborate': '1f50d', // Let me elaborate — позвольте пояснить
  'i-see-your-point-but': '1f4ac', // I see your point, but — я понимаю вашу мысль, но
  'to-sum-up': '1f4dd', // To sum up — подводя итог, резюмируя
  // ── collocations ─────────────────────────────────────────────
  'conduct-research': '1f52c', // conduct research — проводить исследование
  'play-a-crucial-role': '1f3ac', // play a crucial role — играть ключевую роль
  'draw-a-distinction': '2696-fe0f', // draw a distinction — проводить различие
  'raise-concerns': '26a0-fe0f', // raise concerns — вызывать опасения, поднимать вопросы
  'address-an-issue': '1f6e0-fe0f', // address an issue — решать проблему, заниматься вопросом
  'reach-a-consensus': '1f91d', // reach a consensus — прийти к консенсусу
  'pose-a-threat': '1f6a8', // pose a threat — представлять угрозу
  'gain-insight': '1f4a1', // gain insight — получить понимание, разобраться
  'make-a-contribution': '1f381', // make a contribution — вносить вклад
  'take-into-account': '1f9ee', // take into account — принимать во внимание, учитывать
  'shed-light-on': '1f526', // shed light on — проливать свет на, прояснять
  'have-an-impact-on': '1f4a5', // have an impact on — оказывать влияние на
  // ── examverbs ─────────────────────────────────────────────
  'advocate': '1f4e3', // advocate — отстаивать, выступать за
  'mitigate': '1f6e1-fe0f', // mitigate — смягчать, уменьшать (риск)
  'exacerbate': '1f4c9', // exacerbate — усугублять, обострять
  'substantiate': '1f9fe', // substantiate — обосновывать, подкреплять доказательствами
  'undermine': '1f4a5', // undermine — подрывать, ослаблять
  'delineate': '1f4cf', // delineate — очерчивать, ясно описывать
  'juxtapose': '1f5bc-fe0f', // juxtapose — сопоставлять, противопоставлять
  'ascertain': '1f50d', // ascertain — устанавливать, выяснять
  'corroborate': '2705', // corroborate — подтверждать, подкреплять
  'refute': '274c', // refute — опровергать
  'concede': '1f91d', // concede — признавать (правоту, уступку)
  'extrapolate': '1f4c8', // extrapolate — экстраполировать, делать вывод за пределами данных
};

/** Файл 3D-иконки для слова: явный маппинг → эмодзи из карточки → книга-заглушка. */
export function wordIconFile(word: Pick<Word, 'id' | 'word' | 'emoji'>): string {
  return WORD_3D_ICONS[word.id] ?? emoji3dFile(word.emoji) ?? FALLBACK_3D_ICON;
}
