/* Дополнительные бесплатные программы SetchatkaSport (v2). grp:'more' = раздел «Ещё программы».
   watch: подборки видео по теме (поиск YouTube / RuTube). */
window.PROGRAMS = (window.PROGRAMS || []).concat([
  {
    id: 'ppl6', grp: 'more', name: 'Тяни, толкай, ноги ×6', place: 'gym', days: 6, img: 'goal_mass',
    about: 'Популярный сплит для набора массы: жимовые мышцы, тяговые и ноги, круг дважды в неделю. Для тех, у кого уже есть хотя бы полгода опыта.',
    watch: [['Сплит «тяни-толкай-ноги»', 'тяни толкай ноги программа тренировок'], ['Jeff Nippard: PPL', 'Jeff Nippard push pull legs']],
    plan: [
      { name: 'Толкай A: грудь, плечи, трицепс', ex: [['Barbell_Bench_Press_-_Medium_Grip','m'],['wg537','m'],['Seated_Dumbbell_Press','a'],['Side_Lateral_Raise','a'],['wg926','a'],['Triceps_Pushdown_-_Rope_Attachment','a']] },
      { name: 'Тяни A: спина, бицепс', ex: [['Barbell_Deadlift','m'],['Pullups','m'],['Seated_Cable_Rows','m'],['Face_Pull','a'],['EZ-Bar_Curl','a'],['Hammer_Curls','a']] },
      { name: 'Ноги A', ex: [['Barbell_Squat','m'],['Romanian_Deadlift','m'],['Leg_Press','a'],['wg366','a'],['Standing_Calf_Raises','a'],['Hanging_Leg_Raise','c']] },
      { name: 'Толкай B', ex: [['Standing_Military_Press','m'],['Incline_Dumbbell_Press','m'],['Dips_-_Chest_Version','m'],['wg1378','a'],['Cable_Crossover','a'],['EZ-Bar_Skullcrusher','a']] },
      { name: 'Тяни B', ex: [['Bent_Over_Barbell_Row','m'],['Wide-Grip_Lat_Pulldown','m'],['One-Arm_Dumbbell_Row','m'],['wg487','a'],['Barbell_Shrug','a'],['Preacher_Curl','a']] },
      { name: 'Ноги B', ex: [['Front_Squat_Clean_Grip','m'],['wg988','m'],['Hack_Squat','a'],['Lying_Leg_Curls','a'],['Seated_Calf_Raise','a'],['Cable_Crunch','c']] }
    ]
  },
  {
    id: 'pl3', grp: 'more', name: 'Сила: присед, жим, тяга ×3', place: 'gym', days: 3, img: 'goal_strength',
    about: 'Программа для роста рабочих весов в трёх базовых движениях. Каждый день одно главное упражнение и подсобка под него.',
    watch: [['Техника приседа, жима и тяги', 'техника приседа жима становой тяги пауэрлифтинг'], ['Кирилл Сарычев о жиме', 'Кирилл Сарычев жим лежа'], ['Борис Цацулин о силе', 'Борис Цацулин программа сила']],
    plan: [
      { name: 'День приседа', ex: [['Barbell_Squat','m'],['wg977','m'],['Good_Morning','a'],['Leg_Press','a'],['Ab_Roller','c']] },
      { name: 'День жима', ex: [['Barbell_Bench_Press_-_Medium_Grip','m'],['Close-Grip_Barbell_Bench_Press','m'],['Standing_Military_Press','m'],['Seated_Cable_Rows','a'],['Triceps_Pushdown','a']] },
      { name: 'День тяги', ex: [['Barbell_Deadlift','m'],['Rack_Pulls','m'],['Bent_Over_Barbell_Row','m'],['Pullups','a'],['Hyperextensions_Back_Extensions','a'],['Pallof_Press','c']] }
    ]
  },
  {
    id: 'mach3', grp: 'more', name: 'Первый месяц в зале: тренажёры', place: 'gym', days: 3, img: 'p_machine',
    about: 'Для самого первого похода в зал. Тренажёры ведут траекторию, поэтому технику освоить проще и безопаснее. Через месяц переходите на «Всё тело ×3».',
    watch: [['Как пользоваться тренажёрами', 'как пользоваться тренажерами в зале новичку'], ['Первая тренировка в зале', 'первая тренировка в зале новичку']],
    plan: [
      { name: 'Тренировка A', ex: [['Leg_Press','m'],['wg129','m'],['Wide-Grip_Lat_Pulldown','m'],['wg1654','a'],['wg369','a'],['wg2674','c']] },
      { name: 'Тренировка B', ex: [['wg1747','m'],['Machine_Bench_Press','m'],['wg512','m'],['wg366','a'],['wg926','a'],['Plank','c']] },
      { name: 'Тренировка C', ex: [['Hack_Squat','m'],['wg916','m'],['Seated_Cable_Rows','m'],['wg1748','a'],['wg12','a'],['wg1143','c']] }
    ]
  },
  {
    id: 'fem3', grp: 'more', name: 'Девушкам: всё тело и ягодицы ×3', place: 'gym', days: 3, img: 'p_glutes',
    about: 'Всё тело три раза в неделю с акцентом на ноги и ягодицы. Подходит для похудения и для подтянутой фигуры.',
    watch: [['Хип-траст: техника', 'ягодичный мост со штангой хип траст техника'], ['Тренировка ягодиц в зале', 'тренировка ягодиц в зале для девушек']],
    plan: [
      { name: 'Ягодицы и спина', ex: [['wg294','m'],['Romanian_Deadlift','m'],['Wide-Grip_Lat_Pulldown','m'],['wg1131','a'],['wg1748','a'],['wg1091','c']] },
      { name: 'Ноги и плечи', ex: [['Goblet_Squat','m'],['wg1706','m'],['Dumbbell_Shoulder_Press','a'],['Side_Lateral_Raise','a'],['wg366','a'],['Dead_Bug','c']] },
      { name: 'Всё тело', ex: [['Sumo_Deadlift','m'],['Dumbbell_Step_Ups','m'],['Incline_Dumbbell_Press','a'],['Seated_Cable_Rows','a'],['wg1613','a'],['Russian_Twist','c']] }
    ]
  },
  {
    id: 'db3', grp: 'more', name: 'Только гантели ×3', place: 'home', days: 3, img: 'home',
    about: 'Пара разборных гантелей и скамья или стул — и этого хватит на полноценную программу на всё тело дома.',
    watch: [['Тренировка с гантелями дома', 'тренировка с гантелями дома на все тело'], ['Ошибки с гантелями', 'ошибки упражнения с гантелями']],
    plan: [
      { name: 'Тренировка A', ex: [['Goblet_Squat','m'],['Dumbbell_Bench_Press','m'],['One-Arm_Dumbbell_Row','m'],['Dumbbell_Shoulder_Press','a'],['Dumbbell_Bicep_Curl','a'],['Plank','c']] },
      { name: 'Тренировка B', ex: [['wg1652','m'],['wg1084','m'],['Bent_Over_Two-Dumbbell_Row','m'],['Side_Lateral_Raise','a'],['Tricep_Dumbbell_Kickback','a'],['Russian_Twist','c']] },
      { name: 'Тренировка C', ex: [['wg1706','m'],['wg1640','m'],['Arnold_Dumbbell_Press','m'],['wg1642','a'],['Hammer_Curls','a'],['wg1648','c']] }
    ]
  },
  {
    id: 'calis3', grp: 'more', name: 'Турник и брусья ×3', place: 'home', days: 3, img: 'hero',
    about: 'Воркаут на площадке или дома с турником: подтягивания, отжимания, брусья, ноги и пресс собственным весом. Если пока не подтягиваетесь, начните с австралийских подтягиваний.',
    watch: [['Как научиться подтягиваться', 'как научиться подтягиваться с нуля'], ['Воркаут для начинающих', 'воркаут программа для начинающих']],
    plan: [
      { name: 'Тяга и ноги', ex: [['Pullups','m'],['wg1198','m'],['Bodyweight_Squat','m'],['wg984','a'],['wg979','c']] },
      { name: 'Жим и пресс', ex: [['Parallel_Bar_Dip','m'],['Pushups','m'],['wg454','m'],['wg1086','a'],['wg297','c']] },
      { name: 'Всё тело', ex: [['Chin-Up','m'],['Push-Ups_With_Feet_Elevated','m'],['wg988','m'],['wg2681','a'],['wg978','c']] }
    ]
  },
  {
    id: 'kb3', grp: 'more', name: 'Гиря ×3', place: 'home', days: 3, img: 'goal_fit',
    about: 'Одна гиря на всё тело: махи, приседы, жимы и тяги. Силовая выносливость и сжигание калорий за 30 минут.',
    watch: [['Махи гирей: техника', 'махи гирей техника'], ['Тренировка с гирей дома', 'тренировка с гирей дома']],
    plan: [
      { name: 'Тренировка A', ex: [['wg960','m'],['Goblet_Squat','m'],['Alternating_Kettlebell_Press','m'],['Alternating_Kettlebell_Row','a'],['wg1022','c']] },
      { name: 'Тренировка B', ex: [['wg1003','m'],['wg1734','m'],['Kettlebell_Thruster','m'],['wg975','a'],['Russian_Twist','c']] },
      { name: 'Тренировка C', ex: [['One-Arm_Kettlebell_Swings','m'],['wg1641','m'],['Kettlebell_Arnold_Press','m'],['wg1612','a'],['Kettlebell_Halo','c']] }
    ]
  },
  {
    id: 'bands3', grp: 'more', name: 'Резинки и свой вес ×3', place: 'home', days: 3, img: 'p_bands',
    about: 'Набор фитнес-резинок помещается в рюкзак: можно тренироваться дома, на даче и в поездке.',
    watch: [['Тренировка с резинками', 'тренировка с фитнес резинками на все тело']],
    plan: [
      { name: 'Тренировка A', ex: [['Bodyweight_Squat','m'],['Pushups','m'],['Band_Pull_Apart','a'],['wg1613','a'],['Upright_Row_-_With_Bands','a'],['Plank','c']] },
      { name: 'Тренировка B', ex: [['wg999','m'],['Incline_Push-Up','m'],['wg1732','a'],['Band_Hip_Adductions','a'],['Band_Skull_Crusher','a'],['Dead_Bug','c']] },
      { name: 'Тренировка C', ex: [['Single_Leg_Glute_Bridge','m'],['wg1086','m'],['Back_Flyes_-_With_Bands','a'],['Calf_Raises_-_With_Bands','a'],['wg1572','c']] }
    ]
  },
  {
    id: 'back', grp: 'more', extra: true, name: 'Здоровая спина', place: 'any', days: 3, img: 'goal_fit',
    about: 'Мягкий комплекс для мышц-стабилизаторов: кор, ягодицы, подвижность. Подходит при сидячей работе. При боли в спине сначала посоветуйтесь с врачом.',
    watch: [['Упражнения для здоровой спины', 'упражнения для спины при сидячей работе'], ['Сергей Бубновский', 'Бубновский упражнения для спины']],
    plan: [
      { name: 'Кор и ягодицы', ex: [['Cat_Stretch','c'],['wg1572','c'],['Dead_Bug','c'],['wg265','c'],['Side_Bridge','c'],['wg1002','c']] },
      { name: 'Подвижность', ex: [['wg1862','c'],['wg1867','c'],['wg1869','c'],['Superman','c'],['wg1452','c'],['wg1872','c']] }
    ]
  },
  {
    id: 'stretch15', grp: 'more', extra: true, name: 'Растяжка и МФР 15 минут', place: 'any', days: 2, img: 'goal_lose',
    about: 'Заминка после тренировки или отдельное занятие: растяжка основных мышц и раскатка на ролике. Делайте плавно, без боли.',
    watch: [['Растяжка после тренировки', 'растяжка после тренировки 15 минут'], ['Что такое МФР', 'мфр ролик как делать']],
    plan: [
      { name: 'Растяжка', ex: [['wg1874','c'],['wg2687','c'],['wg1870','c'],['wg1239','c'],['wg1230','c'],['wg1232','c']] },
      { name: 'МФР на ролике', ex: [['wg1858','c'],['wg1855','c'],['wg1857','c'],['wg1859','c'],['wg1854','c'],['wg1860','c']] }
    ]
  },
  {
    id: 'hiit20', grp: 'more', extra: true, name: 'Интервалы HIIT 20 минут', place: 'home', days: 2, img: 'p_hiit',
    about: 'Короткая интенсивная тренировка без инвентаря: 40 секунд работы, 20 отдыха. Пульс высоко, калорий много, времени мало.',
    watch: [['HIIT дома', 'hiit тренировка дома 20 минут']],
    plan: [
      { name: 'Круг 1', ex: [['wg320','k'],['Bodyweight_Squat','m'],['Mountain_Climbers','k'],['wg984','m'],['wg983','k'],['Plank','c']] },
      { name: 'Круг 2', ex: [['wg285','k'],['Freehand_Jump_Squat','m'],['wg1091','c'],['wg999','m'],['Rope_Jumping','k'],['wg1193','c']] }
    ]
  }
]);
