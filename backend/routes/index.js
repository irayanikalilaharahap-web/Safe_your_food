const express = require('express');
const { wrap } = require('../utils/errors');
const { requireUser, requireAdmin } = require('../middleware/auth');
const auth = require('../controllers/authController');
const recipes = require('../controllers/recipeController');
const stock = require('../controllers/stockController');
const saved = require('../controllers/savedController');
const me = require('../controllers/meController');
const tips = require('../controllers/tipsController');
const admin = require('../controllers/adminController');

const router = express.Router();
const W = h => wrap(h);

router.get('/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

/* Autentikasi pengguna */
router.post('/auth/register', W(auth.register));
router.post('/auth/login', W(auth.login));
router.post('/auth/logout', auth.logout);
router.get('/auth/me', W(auth.me));

/* Resep */
router.get('/recipes', W(recipes.list));
router.get('/recipes/mine', requireUser, W(recipes.mine));
router.get('/recipes/recommend', requireUser, W(recipes.recommend));
router.get('/recipes/:id', W(recipes.get));
router.post('/recipes', requireUser, W(recipes.create));
router.put('/recipes/:id', requireUser, W(recipes.update));
router.delete('/recipes/:id', requireUser, W(recipes.remove));

/* Stok kulkas */
router.get('/stok', requireUser, W(stock.list));
router.post('/stok', requireUser, W(stock.create));
router.put('/stok/:id', requireUser, W(stock.update));
router.patch('/stok/:id/status', requireUser, W(stock.setStatus));
router.delete('/stok/:id', requireUser, W(stock.remove));

/* Simpanan */
router.get('/simpanan', requireUser, W(saved.list));
router.post('/simpanan/:resepId', requireUser, W(saved.add));
router.delete('/simpanan/:resepId', requireUser, W(saved.remove));

/* Stok + simpanan sekaligus (dipakai frontend) */
router.get('/me/data', requireUser, W(me.get));
router.put('/me/data', requireUser, W(me.put));

/* Tips (publik) */
router.get('/tips', W(tips.list));

/* Admin */
router.post('/admin/login', W(admin.login));
router.post('/admin/logout', admin.logout);
router.get('/admin/me', W(admin.me));

const A = express.Router();
A.use(requireAdmin);
A.get('/stats', W(admin.stats));
A.get('/export', W(admin.exportAll));
A.get('/tips', W(tips.list));          // bentuk sama dengan GET /tips (dipakai panel admin)
A.get('/tips/raw', W(tips.listRaw));   // daftar dengan id, untuk uji CRUD per tips
A.put('/tips', W(tips.replaceAll));
A.delete('/tips', W(tips.clear));
A.post('/tips', W(tips.create));
A.put('/tips/:id', W(tips.update));
A.delete('/tips/:id', W(tips.remove));
A.get('/default-recipes', W(admin.defaultList));
A.post('/default-recipes', W(admin.defaultCreate));
A.put('/default-recipes/:id', W(admin.defaultUpdate));
A.delete('/default-recipes/:id', W(admin.defaultRemove));
A.get('/recipes', W(admin.communityList));
A.patch('/recipes/:id', W(admin.communityHide));
A.delete('/recipes/:id', W(admin.communityRemove));
A.get('/users', W(admin.users));
A.post('/users/:key/ban', W(admin.ban));
A.post('/users/:key/unban', W(admin.unban));
A.delete('/users/:key', W(admin.removeUser));
router.use('/admin', A);

module.exports = router;
