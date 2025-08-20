describe('UI basic health', () => {
  it('serves the home page', () => {
    cy.visit('/');
    cy.contains(/next|welcome|hello/i);
  });

  it('api health via UI route handler', () => {
    cy.request('/api/health').its('status').should('eq', 200);
  });
});
