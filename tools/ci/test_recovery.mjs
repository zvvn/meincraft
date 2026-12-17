// Exercise the actual server scripts with in-memory NBT, players and scheduled events.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { test } from 'node:test'
import assert from 'node:assert/strict'

class Tag extends Map {
  contains(k) { return this.has(k) }
  remove(k) { this.delete(k) }
  isEmpty() { return !this.size }
  getAllKeys() { return [...this.keys()] }
  getCompound(k) { return this.get(k) ?? new Tag() }
  getString(k) { return this.get(k) ?? '' }
  getBoolean(k) { return !!this.get(k) }
}
for (const type of ['', 'Int', 'Boolean', 'String', 'Long', 'Double', 'Float']) {
  Tag.prototype['put' + type] = Tag.prototype.set
  if (type && !Tag.prototype['get' + type]) Tag.prototype['get' + type] = function(k) { return this.get(k) ?? 0 }
}

function fixture() {
  const commands = [], jobs = [], events = {}, received = []
  const server = {
    persistentData: new Tag(), players: [], tickCount: 40, registryAccess() {},
    runCommandSilent(cmd) { commands.push(cmd) },
    getAllLevels: () => [{dimension: 'arpg:maps'}],
    scheduleInTicks(delay, fn) { jobs.push({ delay, fn }) }
  }
  const listen = group => new Proxy({}, { get: (_, name) => (...args) => {
    (events[group + name] ??= []).push(args.at(-1))
  }})
  const player = uuid => ({
    server, uuid, username: uuid, persistentData: new Tag(), tickCount: 40, lvl: 30,
    tags: { contains: t => ['arpg_class_warrior', 'arpg_gate_mid'].includes(t), forEach() {}, remove() {} },
    level: {dimension: 'minecraft:overworld', getBlock: () => ({id: 'kubejs:map_device'})},
    inventory: {getContainerSize: () => 0}, x: 0, y: 0, z: 0, tell() {},
    isRemoved: () => false, isAlive: () => true, getLastHurtByMob: () => null,
    isSpectator: () => false, hasPermissions: () => false
  })
  const context = {
    global: {arpgShared: {}}, console,
    Java: {loadClass: name => ({
      DataComponents: {}, CompoundTag: Tag, ResourceLocation: {parse: id => id},
      SkillsMod: {getInstance: () => ({getExperienceLevel: p => ({isPresent: () => true, get: () => p.lvl})})},
      ItemStack: {parse: (_, data) => ({orElse: () => data.get('stack')})}
    })[name.split('.').pop()]},
    ServerEvents: listen('server'), PlayerEvents: listen('player'), EntityEvents: listen('entity'),
    ItemEvents: listen('item'), BlockEvents: listen('block'),
    Text: new Proxy({}, {get: () => () => ({append() {return this}, clickRunCommand() {return this}})}),
    arpgHoOnline: (s, id) => s.players.find(p => p.uuid === id),
    arpgGive(p, item) { received.push([p.uuid, item]); return true },
    arpgStashList: p => ({size: () => p.stash?.length ?? 0, getCompound: i => p.stash[i]}),
    arpgHoTeleport(p) { p.entered = true },
    arpgFtbTeams: () => ({api: () => ({getManager: () => ({getTeamForPlayer: () => ({
      isPresent: () => true, get: () => ({isPartyTeam: () => true, getMembers: () => ['host','guest']})
    })})})})
  }
  const source = ['00_arpg_config','arpg_classes','arpg_trials','arpg_maps_data','arpg_maps']
    .map(name => readFileSync(new URL('../../kubejs/server_scripts/' + name + '.js', import.meta.url), 'utf8')).join('\n')
  const api = runInNewContext(source + '\n;({arpgUseKey, arpgRecoverTrialKey, arpgMpBuild, arpgMpGet, arpgMpAll, arpgMpAbort, arpgMpEnter, arpgMpLocked, ARPG_MP_NEAR})', context)
  const fire = (event, p) => events[event].forEach(f => f({server, player: p}))
  return {api, player, server, jobs, commands, received, fire}
}

test('trial migration recalculates points once and keeps valid v7 builds', () => {
  for (const [version, layers, majors, points] of [[6,1,0,3],[6,2,0,7],[7,1,1,3],[7,1,2,3]]) {
    const {player, fire, commands} = fixture()
    const p = player('Alice')
    p.tags.forEach = f => { for (let i = 0; i < majors; i++) f('arpg_ax_' + i) }
    p.persistentData.set('arpg_tree_version', version).set('arpg_asc_layers', layers).set('arpg_asc_class','warrior:' + layers)
    for (let i = 0; i < 2; i++) { fire('playerloggedIn', p); fire('playertick', p) }
    assert.deepEqual(commands.filter(c => c.includes('points set')), ['puffish_skills points set Alice arpg:asc_warrior ' + points])
    if (version === 7) assert.equal(commands.filter(c => c.includes('skills reset') && c.includes('arpg:asc_')).length, majors > 1 ? 1 : 0)
  }
})

test('full arenas keep the key, logout frees the slot, old callbacks cannot touch its new owner', () => {
  const {api, player, jobs, fire, server} = fixture()
  let spent = 0
  const start = p => api.arpgUseKey({player:p, cancel(){}, item:{get(){}, shrink(){spent++}}}, 1)
  const first = player('first')
  start(first)
  for (let i = 1; i <= 16; i++) start(player(String(i)))
  assert.equal(spent, 16)
  fire('playerloggedOut', first)
  jobs.pop().fn()
  start(player('next'))
  assert.equal(spent, 17)
  jobs.shift().fn()
  fire('playerloggedIn', first)
  jobs.pop().fn()
  assert.match(server.persistentData.getString('arpg_arena_owner_0'), /^next:/)
  fire('serverloaded')
  assert.equal(server.persistentData.has('arpg_arena_owner_0'), false)
})

test('key replacement requires the active challenge and checks bags, stash and cooldown', () => {
  const {api, player, received} = fixture()
  const p = player('Alice'), id = 'kubejs:trial_key_1'
  const claim = () => api.arpgRecoverTrialKey(p)
  assert.equal(claim(), 0)
  p.persistentData.set('arpg_trial1_warrior_done', true)
  p.stash = [new Tag([['id',id]])]
  assert.equal(claim(), 0)
  p.stash = []
  p.inventory = {getContainerSize: () => 1, getItem: () => ({id})}
  assert.equal(claim(), 0)
  p.inventory.getItem = () => ({id:'minecraft:air'})
  assert.equal(claim(), 1)
  assert.equal(claim(), 0)
  assert.equal(received.length, 1)
  assert.equal(received[0][1], id + '[custom_data={arpg_replacement:"Alice:warrior"}]')
  const other = player('other')
  const item = {get: () => ({copyTag: () => new Tag([['arpg_replacement','Alice:warrior']])})}
  api.arpgUseKey({player:other, cancel(){}, item}, 1)
  assert.equal(other.persistentData.has('arpg_arena_slot'), false)
})

test('interrupted builds release chunks and return exactly one original stack even across reconnects', () => {
  for (const mode of ['startup','timeout','online']) {
    const {api, player, server, commands, fire, received, jobs} = fixture()
    const p = player('host')
    if (mode === 'online') server.players.push(p)
    const held = {count: 2, copy() {return {setCount(n){this.count=n}, save(){return new Tag([['stack',{count:this.count, name:'Rare',isEmpty:()=>false}]])}}},
      shrink(n) {this.count -= n}}
    api.arpgMpBuild(server, {tier:1, theme:'crypt', rarity:'rare', name:'Rare', mods:[]}, {uuid:p.uuid,name:p.uuid,held}, () => {})
    assert.equal(held.count, 1)
    if (mode === 'startup') fire('serverloaded')
    else if (mode === 'timeout') {server.tickCount = 1267; fire('servertick')}
    else assert.equal(api.arpgMpAbort(server, 0), true)
    assert.equal(api.arpgMpGet(server, 0), null)
    assert.equal(commands.filter(c => c.includes('forceload remove')).length, 1)
    assert.equal(received.length, mode === 'online' ? 1 : 0)
    jobs.shift().fn()
    fire('playerloggedIn', player('guest'))
    fire('playerloggedIn', p)
    fire('playerloggedIn', p)
    assert.equal(received.length, 1)
    assert.equal(received[0][0], 'host')
    assert.equal(received[0][1].count, 1)
    assert.equal(received[0][1].name, 'Rare')
  }
})

test('a level 1 party guest can enter a tier 3 map but cannot open it', () => {
  const {api, server, player, fire} = fixture()
  const guest = player('guest')
  guest.lvl = 1
  api.ARPG_MP_NEAR.guest = {dim:guest.level.dimension, x:0,y:0,z:0}
  const rec = new Tag([['owner','host'],['state','open'],['tier',3],['portals',6]])
  api.arpgMpAll(server).put('0', rec)
  fire('serverloaded')
  assert.ok(api.arpgMpLocked(guest, 3))
  assert.equal(api.arpgMpEnter(guest, 0), 1)
  assert.equal(guest.entered, true)
  assert.equal(rec.getInt('portals'), 5)
})
