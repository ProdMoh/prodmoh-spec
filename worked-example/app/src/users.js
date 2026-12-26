// regions: null means every region
const users = {
  maya: { name: 'Maya', role: 'finance-manager', regions: ['North'] },
  omar: { name: 'Omar', role: 'finance-manager', regions: null },
  ines: { name: 'Ines', role: 'finance-manager', regions: [] }
};
module.exports = { getUser: id => users[id] };
